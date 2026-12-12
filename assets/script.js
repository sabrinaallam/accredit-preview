(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Year
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Header
  var head = document.querySelector('.site-head');
  function onScroll() { if (head) head.classList.toggle('scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  var menuBtn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (menuBtn && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  // Hero report: indicators move from "Not met" to "Met". The one animated moment on the page.
  var report = document.getElementById('report');
  if (report) {
    var pills = Array.prototype.slice.call(report.querySelectorAll('[data-flip]'));
    var meter = document.getElementById('meter');
    var count = document.getElementById('count');
    var stamp = document.getElementById('stamp');
    var total = report.querySelectorAll('.pill').length;
    var met = total - pills.length;

    function setMet(n) {
      meter.style.width = (n / total * 100) + '%';
      count.textContent = n + ' of ' + total + ' met';
    }
    function finish() { stamp.classList.add('on'); }
    function run() {
      if (reduce) {
        pills.forEach(function (p) { p.className = 'pill yes'; p.textContent = 'Met'; });
        setMet(total); finish();
        return;
      }
      pills.forEach(function (p, i) {
        setTimeout(function () {
          p.classList.add('flip');
          setTimeout(function () { p.className = 'pill yes flip'; p.textContent = 'Met'; }, 250);
          met += 1; setMet(met);
          if (i === pills.length - 1) setTimeout(finish, 650);
        }, 1100 + i * 950);
      });
    }
    setMet(met);
    if ('IntersectionObserver' in window) {
      var ro = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { run(); ro.disconnect(); }
      }, { threshold: 0.4 });
      ro.observe(report);
    } else { run(); }
  }

  /* ===== Planner band: start =====
     Self-contained. Delete with the planner block in index.html and in styles.css. */
  (function () {
    var grid = document.getElementById('planner-grid');
    var input = document.getElementById('planner-date');
    var out = document.getElementById('planner-count');
    var note = document.getElementById('planner-note');
    if (!grid || !input || !out) return;

    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var first = new Date(today.getFullYear(), today.getMonth(), 1);
    var last = new Date(today.getFullYear(), today.getMonth() + 12, 0);
    var pick = new Date(today); pick.setDate(pick.getDate() + 112); // example: sixteen weeks out
    var touched = false;

    function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function parse(v) { var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    function el(tag, cls, txt) { var e = document.createElement(tag); e.className = cls; if (txt != null) e.textContent = txt; return e; }

    var tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    input.min = iso(tomorrow); input.max = iso(last);

    function build(focusPick) {
      var frag = document.createDocumentFragment();
      var hd = el('div', 'p-row p-hd'); hd.setAttribute('aria-hidden', 'true'); hd.appendChild(el('div', '', ''));
      for (var n = 1; n <= 31; n++) hd.appendChild(el('div', '', n));
      frag.appendChild(hd);
      var focusEl = null;
      for (var i = 0; i < 12; i++) {
        var ms = new Date(first.getFullYear(), first.getMonth() + i, 1), y = ms.getFullYear(), m = ms.getMonth();
        var dim = new Date(y, m + 1, 0).getDate();
        var row = el('div', 'p-row');
        var lab = el('div', 'p-m', MON[m]); if (i === 0 || m === 0) lab.appendChild(el('span', '', y));
        row.appendChild(lab);
        for (var d = 1; d <= 31; d++) {
          if (d > dim) { row.appendChild(el('div', 'p-d x')); continue; }
          var dt = new Date(y, m, d), t = dt.getTime(), b = el('button', 'p-d'); b.type = 'button'; b.tabIndex = -1;
          var name = dt.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          if (dt.getDay() === 0 || dt.getDay() === 6) b.classList.add('we');
          if (t < today.getTime()) { b.classList.add('past'); b.disabled = true; }
          else if (t === today.getTime()) { b.classList.add('today'); b.disabled = true; name += ', Today'; }
          else if (t < pick.getTime()) { b.classList.add('span'); }
          else if (t === pick.getTime()) { b.classList.add('pick'); b.tabIndex = 0; b.setAttribute('aria-pressed', 'true'); name += ', Assessment day'; focusEl = b; }
          b.setAttribute('aria-label', name);
          b.dataset.date = iso(dt);
          row.appendChild(b);
        }
        frag.appendChild(row);
      }
      grid.textContent = '';
      grid.appendChild(frag);
      if (focusPick && focusEl) focusEl.focus({ preventScroll: true });

      var days = Math.round((pick - today) / 864e5), w = Math.floor(days / 7);
      out.textContent = (days < 14 ? days + (days === 1 ? ' day' : ' days') : w + ' weeks') + ' until assessment day';
      input.value = iso(pick);
      if (note) note.hidden = touched;
    }

    grid.addEventListener('click', function (e) {
      var b = e.target.closest('button.p-d'); if (!b || b.disabled) return;
      pick = parse(b.dataset.date); touched = true; build(true);
    });
    // One tab stop for the whole planner; arrow keys move between days and months.
    grid.addEventListener('keydown', function (e) {
      var b = e.target.closest('button.p-d'); if (!b) return;
      var d = parse(b.dataset.date);
      if (e.key === 'ArrowRight') d.setDate(d.getDate() + 1);
      else if (e.key === 'ArrowLeft') d.setDate(d.getDate() - 1);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var day = d.getDate();
        d = new Date(d.getFullYear(), d.getMonth() + (e.key === 'ArrowDown' ? 1 : -1), 1);
        d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
      } else return;
      e.preventDefault();
      var to = grid.querySelector('button.p-d[data-date="' + iso(d) + '"]');
      if (to && !to.disabled) { b.tabIndex = -1; to.tabIndex = 0; to.focus(); }
    });
    input.addEventListener('change', function () {
      if (!input.value) return;
      var d = parse(input.value);
      if (isNaN(d) || d <= today || d > last) { input.value = iso(pick); return; }
      pick = d; touched = true; build(false);
    });
    build(false);
  })();
  /* ===== Planner band: end ===== */

  // Enquiry form
  var form = document.getElementById('enquiry');
  if (form) {
    // Preselect package from ?package=
    var want = new URLSearchParams(window.location.search).get('package');
    if (want) {
      var pre = form.querySelector('input[data-pkg="' + want.toLowerCase().replace(/[^a-z]/g, '') + '"]');
      if (pre) pre.checked = true;
    }

    var messages = {
      name: 'Please add your name.',
      role: 'Please choose your role.',
      email: 'Please add a valid email address.',
      clinicName: 'Please add your clinic name.',
      clinicLocation: 'Please add your clinic location.',
      clinicSize: 'Please choose a clinic size.',
      accreditationBody: 'Please choose an agency, or "Not sure".',
      assessmentDate: 'Please choose a rough timeframe.',
      packageInterest: 'Please choose a package, or "Not sure yet".',
      situation: 'Please tell us a little about your situation.'
    };

    function fieldOf(name) {
      var el = form.elements[name];
      var node = el && el.length && !el.tagName ? el[0] : el;
      return node ? node.closest('.field') : null;
    }
    function valueOf(name) {
      var el = form.elements[name];
      if (!el) return '';
      return (el.value || '').trim();
    }
    function check(name) {
      var v = valueOf(name), ok = v.length > 0;
      if (name === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      var f = fieldOf(name);
      if (f) {
        f.classList.toggle('bad', !ok);
        var err = f.querySelector('.err');
        if (err) err.textContent = ok ? '' : messages[name];
      }
      return ok;
    }

    Object.keys(messages).forEach(function (name) {
      var el = form.elements[name];
      var list = el && el.length && !el.tagName ? Array.prototype.slice.call(el) : [el];
      list.forEach(function (node) {
        if (!node) return;
        node.addEventListener('change', function () { check(name); });
        node.addEventListener('blur', function () { if (fieldOf(name).classList.contains('bad')) check(name); });
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(messages).forEach(function (name) {
        if (!check(name) && !firstBad) firstBad = fieldOf(name);
      });
      var errBox = document.getElementById('form-error');
      errBox.hidden = true;
      if (firstBad) {
        firstBad.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        var focusable = firstBad.querySelector('input, select, textarea');
        if (focusable) focusable.focus({ preventScroll: true });
        return;
      }
      if (form.elements._gotcha.value) return; // bot

      var btn = document.getElementById('send');
      var label = btn.firstChild;
      btn.disabled = true; label.textContent = 'Sending… ';

      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      data._replyto = data.email;

      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error('bad response');
        form.hidden = true;
        var thanks = document.getElementById('thanks');
        thanks.hidden = false;
        thanks.focus();
        thanks.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }).catch(function () {
        btn.disabled = false; label.textContent = 'Send enquiry ';
        errBox.hidden = false;
        errBox.innerHTML = 'Something went wrong sending that. Please try again, or email us at <a href="mailto:hello@accreditmyclinic.au">hello@accreditmyclinic.au</a>.';
      });
    });
  }
})();

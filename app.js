(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- particle canvas: floating hearts + bursts ---------------- */
  const cv = $('#fx'), ctx = cv.getContext('2d');
  let W, H, DPR;
  const parts = [];
  function size() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  size(); addEventListener('resize', size);

  const PINKS = ['#ff4f9a', '#ff8fbf', '#ffb3d1', '#c77dff', '#ffd6e7', '#ff6fae', '#fff'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function heartPath(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * .3);
    ctx.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .3);
    ctx.bezierCurveTo(x - s * .5, y + s * .6, x, y + s * .8, x, y + s);
    ctx.bezierCurveTo(x, y + s * .8, x + s * .5, y + s * .6, x + s * .5, y + s * .3);
    ctx.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3);
    ctx.fill();
  }
  function star(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, rr = i % 2 ? r * .35 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.fill();
  }

  // ambient hearts drifting up
  function ambient() {
    parts.push({
      kind: Math.random() < .7 ? 'heart' : 'star', ambient: true,
      x: Math.random() * W, y: H + 20, vx: (Math.random() - .5) * .3, vy: -(.3 + Math.random() * .6),
      s: 8 + Math.random() * 14, c: pick(PINKS.slice(0, 5)), a: .35 + Math.random() * .35,
      w: Math.random() * 6, life: 1e9
    });
  }

  function burst(x, y, n = 18, kinds = ['heart', 'star']) {
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
      parts.push({
        kind: pick(kinds), x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2, g: .12,
        s: 8 + Math.random() * 12, c: pick(PINKS), a: 1, life: 70 + Math.random() * 40, w: 0
      });
    }
  }

  function confetti(n = 160) {
    for (let i = 0; i < n; i++) {
      parts.push({
        kind: Math.random() < .25 ? 'heart' : 'rect', x: Math.random() * W, y: -20 - Math.random() * H * .5,
        vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, g: .03, s: 6 + Math.random() * 8,
        c: pick(PINKS), a: 1, life: 260, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, w: 0
      });
    }
  }

  let t = 0;
  function loop() {
    t++;
    ctx.clearRect(0, 0, W, H);
    if (!reduce && t % 22 === 0 && parts.filter(p => p.ambient).length < 26) ambient();
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx + (p.ambient ? Math.sin((t + p.w * 50) / 60) * .4 : 0);
      p.y += p.vy; if (p.g) p.vy += p.g;
      p.life--;
      if (!p.ambient && p.life < 30) p.a = Math.max(0, p.life / 30);
      if (p.life <= 0 || p.y < -40 || p.y > H + 60) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
      if (p.kind === 'heart') heartPath(p.x, p.y, p.s);
      else if (p.kind === 'star') star(p.x, p.y, p.s * .6);
      else { p.rot += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  }
  loop();

  // tap anywhere for a little heart pop
  addEventListener('pointerdown', e => {
    if (e.target.closest('button, .card, .balloon, .stack, .candle')) return;
    burst(e.clientX, e.clientY, 7, ['heart']);
  });

  /* ---------------- music: Happy Birthday (public domain), music-box synth ---------------- */
  let ac, playing = false, timer;
  const N = { G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784 };
  const tune = [
    ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
    ['G4', .75], ['G4', .25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
    ['G4', .75], ['G4', .25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 2],
    ['F5', .75], ['F5', .25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 3]
  ];
  function bell(f, when, dur) {
    [1, 2, 3.01].forEach((m, i) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      const v = [.18, .06, .025][i];
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(v, when + .01);
      g.gain.exponentialRampToValueAtTime(.0001, when + Math.max(.6, dur * 1.6));
      o.connect(g).connect(ac.destination);
      o.start(when); o.stop(when + dur * 1.6 + .7);
    });
  }
  function playTune() {
    const beat = .42; let when = ac.currentTime + .1;
    tune.forEach(([n, b]) => { bell(N[n], when, b * beat); when += b * beat; });
    timer = setTimeout(() => playing && playTune(), (when - ac.currentTime + 1.2) * 1000);
  }
  function startMusic() {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume(); playing = true; $('#music').classList.add('on'); playTune();
  }
  function stopMusic() { playing = false; clearTimeout(timer); $('#music').classList.remove('on'); if (ac) ac.suspend(); }
  $('#music').addEventListener('click', () => playing ? stopMusic() : startMusic());

  function chime(f = 880) {
    if (!ac) return;
    ac.resume(); bell(f, ac.currentTime, .3);
  }

  /* ---------------- intro gift ---------------- */
  document.body.classList.add('locked');
  $('#gift').addEventListener('click', e => {
    const g = e.currentTarget; if (g.classList.contains('open')) return;
    g.classList.add('open');
    const r = g.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + 40, 50);
    try { startMusic(); } catch (_) {}
    setTimeout(() => { confetti(); $('#intro').classList.add('gone'); document.body.classList.remove('locked'); }, 650);
  });

  /* ---------------- hero name letters + photo stack ---------------- */
  const nm = $('#name');
  nm.innerHTML = [...nm.textContent].map((c, i) => `<span class="ch" style="--i:${i}">${c}</span>`).join('');

  const stack = $('#stack');
  stack.addEventListener('click', () => {
    const top = stack.lastElementChild;
    if (top.classList.contains('fly')) return;
    top.classList.add('fly'); chime(988);
    setTimeout(() => { stack.prepend(top); top.classList.remove('fly'); }, 320);
  });

  /* ---------------- flip cards ---------------- */
  const cards = [
    ['glam1', 'cute face alert', '😼', 'Cute face, but boy, can she be vicious.'],
    ['mint', 'unfiltered joy', '🦋', 'That laugh? Officially the best sound in the world.'],
    ['brown', 'wrapped in heritage', '✨', 'Wrapped in heritage, adorned in elegance.'],
    ['hat', 'shopping spree', '🛍️', 'Lost in the stationery aisle. Again. Happily.'],
    ['mirror', 'mirror selfie queen', '🪞', 'Mirror selfie champion, undefeated.'],
    ['glam2', 'hot mess, blessed', '💋', 'God bless this gorgeous hot mess.'],
    ['brownback', 'over the shoulder', '💫', 'The over-the-shoulder look that ends conversations.'],
    ['red', 'dreamy eyes', '🌹', 'Those eyes could start a whole poem.'],
  ];
  $('#grid').innerHTML = cards.map(([img, tag, emo, txt]) => `
    <button class="card" aria-label="Flip card: ${tag}">
      <span class="inner">
        <span class="face front-f"><img src="photos/${img}.jpg" alt="Vidisha, ${tag}" loading="lazy"><span class="tag">${tag}</span></span>
        <span class="face back"><span class="emo">${emo}</span><span class="txt">${txt}</span></span>
      </span>
    </button>`).join('');
  document.querySelectorAll('.card').forEach(c => c.addEventListener('click', e => {
    c.classList.toggle('flipped');
    if (c.classList.contains('flipped')) { burst(e.clientX, e.clientY, 10); chime(1175); }
  }));

  /* ---------------- sparkle button ---------------- */
  $('#sparkleBtn').addEventListener('click', e => {
    const r = e.currentTarget.getBoundingClientRect();
    for (let i = 0; i < 4; i++) setTimeout(() => burst(r.left + r.width / 2, r.top, 18, ['star']), i * 120);
    chime(1319);
  });

  /* ---------------- balloons ---------------- */
  const wishes = [
    'May your year be as pink as you want it to be 💗',
    'More cake. Always more cake 🍰',
    'May every selfie be a first-take selfie 📸',
    'Endless giggles and zero bad hair days 💁‍♀️',
    'Dreams big enough to scare you, and the courage to chase them 🌟',
    'Glam on the outside, sunshine on the inside ☀️',
    'Lots of travel, lots of twirls, lots of love ✈️',
    'Stay exactly this wonderful, forever 🎀',
  ];
  const BCOL = ['#ff6fae', '#ffb3d1', '#c77dff', '#ff8fbf', '#ffd0e3', '#ff4f9a', '#e3cfff', '#ff9cc7'];
  const sky = $('#sky'); let popped = 0;
  wishes.forEach((w, i) => {
    const b = document.createElement('button');
    b.className = 'balloon';
    b.setAttribute('aria-label', 'Pop balloon ' + (i + 1));
    const col = i % 4, row = Math.floor(i / 4);
    b.style.left = `calc(${8 + col * 23 + (row ? 10 : 0)}% - 10px)`;
    b.style.top = `${10 + row * 42 + (i % 2) * 6}%`;
    b.style.setProperty('--c', BCOL[i]);
    b.style.setProperty('--d', (2.2 + Math.random() * 1.6) + 's');
    b.style.animationDelay = (-Math.random() * 2) + 's';
    b.addEventListener('click', e => {
      b.classList.add('pop'); burst(e.clientX, e.clientY, 16); chime(660 + i * 60);
      const el = $('#wish'); el.textContent = w; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
      $('#popped').textContent = ++popped;
      if (popped === wishes.length) setTimeout(() => { confetti(); el.textContent = 'All wishes unlocked. They are all coming true 💖'; }, 900);
    });
    sky.appendChild(b);
  });

  /* ---------------- cake ---------------- */
  const candles = $('#candles'); let lit = 5;
  for (let i = 0; i < 5; i++) {
    const c = document.createElement('button');
    c.className = 'candle'; c.setAttribute('aria-label', 'Blow out candle ' + (i + 1));
    c.innerHTML = '<span class="flame"></span>';
    c.addEventListener('click', () => {
      if (c.classList.contains('out')) return;
      c.classList.add('out'); chime(523 + i * 80);
      const s = document.createElement('span'); s.className = 'smoke'; c.appendChild(s);
      setTimeout(() => s.remove(), 1000);
      if (--lit === 0) {
        $('#cakeHint').textContent = 'yayyy! 🎉 happy birthday!';
        confetti(220);
        setTimeout(() => { const r = $('#cakeReal'); r.hidden = false; r.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 1100);
      }
    });
    candles.appendChild(c);
  }

  /* ---------------- favourite food ---------------- */
  const yums = ['Yummmm! 😋', 'Ek aur? 🤭', 'Bubu ka favourite 💛', 'Extra chutney please 🥥', 'Diet kal se 😜'];
  let yi = 0;
  document.querySelectorAll('.yum').forEach(b => b.addEventListener('click', e => {
    b.classList.remove('bite'); void b.offsetWidth; b.classList.add('bite');
    burst(e.clientX, e.clientY, 14); chime(880 + yi * 40);
    const t = $('#yumtext'); t.textContent = yums[yi++ % yums.length];
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }));

  /* ---------------- envelope ---------------- */
  $('#envelope').addEventListener('click', e => {
    const env = e.currentTarget; if (env.classList.contains('open')) return;
    env.classList.add('open'); $('#envHint').textContent = 'happy birthday, Bubu 💗';
    const r = env.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 30, ['heart']);
    chime(784); setTimeout(() => chime(1047), 200);
    // make sure the opened letter never covers the heading above it
    setTimeout(() => {
      const h = env.parentElement.querySelector('h2').getBoundingClientRect();
      const p = env.querySelector('.paper').getBoundingClientRect();
      const gap = h.bottom + 16 - p.top;
      if (gap > 0) env.style.marginTop = (parseFloat(getComputedStyle(env).marginTop) + gap) + 'px';
    }, 1400);
  });

  /* ---------------- reveal on scroll ---------------- */
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: .15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
})();

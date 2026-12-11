/* ========== Helpers ========== */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 3);

/* ========== 1. Gate: open on tap / key / after few seconds ========== */
const gate = $('#gate');
document.body.classList.add('locked');

function openGate() {
  if (gate.classList.contains('open')) return;
  gate.classList.add('open');
  document.body.classList.add('ready');
  setTimeout(() => {
    document.body.classList.remove('locked');
    gate.remove();
  }, 1800);
}
gate.addEventListener('click', () => { startMusic(); openGate(); });
['wheel', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, openGate, { once: true, passive: true }));
setTimeout(openGate, 3200);

/* ========== 2. Background music: starts on the first tap ========== */
const bgm = $('#bgm');
bgm.volume = 0.6;
function startMusic() {
  if (!bgm.paused) return;
  bgm.play().catch(() => {});
}
// Browsers allow audio only after a real user gesture (click / touch / key)
['click', 'touchend', 'keydown'].forEach(ev => window.addEventListener(ev, startMusic, { once: true }));

/* ========== 3. Smooth scroll-driven animations ========== */
// Each [data-pin] section is tall; progress (0 -> 1) tells how far we scrolled inside it.
const pins = $$('[data-pin]').map(el => ({ el, cur: 0, prev: 0, sway: 0, type: el.dataset.pin }));

const handlers = {
  // Scroll opens (paper grows), then the text moves up inside it
  unroll(p) {
    const paper = $('.paper', p.el);
    const inner = $('.paper-inner', p.el);
    const maxH = innerHeight * 0.62;
    const open = ease(clamp(p.cur / 0.22));
    paper.style.height = open * maxH + 'px';
    const overflow = Math.max(0, inner.scrollHeight - maxH + 30);
    inner.style.transform = `translateY(${-overflow * clamp((p.cur - 0.22) / 0.72)}px)`;
  },

  // Horizontal move + swinging frames
  gallery(p) {
    const track = $('.track', p.el);
    const max = track.scrollWidth - innerWidth;
    track.style.transform = `translate3d(${-max * p.cur}px,0,0)`;
    const speed = (p.cur - p.prev) * max;            // px moved this frame
    p.prev = p.cur;
    p.sway += (clamp(speed * 0.9, -12, 12) - p.sway) * 0.12;
    const t = performance.now() / 1000;
    $$('.frame', p.el).forEach((f, i) => {
      f.style.transform = `rotate(${p.sway + Math.sin(t * 1.1 + i) * 0.5}deg)`;
    });
  }
};

function tick() {
  pins.forEach(p => {
    const r = p.el.getBoundingClientRect();
    const target = clamp(-r.top / (r.height - innerHeight));
    p.cur += (target - p.cur) * 0.09;                  // lerp = smooth feel
    if (Math.abs(target - p.cur) < 0.0002) p.cur = target;
    handlers[p.type](p);
  });
  requestAnimationFrame(tick);
}
tick();

/* ========== 4. Save the date: reels + gold sparkles ========== */
$$('.reel').forEach(reel => {
  const items = reel.dataset.list.split(',');
  reel.innerHTML = `<span class="reel-track" style="--n:${items.length}">${items.map(v => `<span>${v}</span>`).join('')}</span>`;
});

const sparkles = $('#sparkles');
function burst() {
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 80 + Math.random() * 260;
    const s = document.createElement('i');
    s.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d * 0.7 - 30}px;--s:${4 + Math.random() * 9}px;--d:${Math.random() * 0.6}s`;
    sparkles.appendChild(s);
    setTimeout(() => s.remove(), 3200);
  }
}

/* ========== 5. Reveal on enter (IntersectionObserver) ========== */
const saveSec = $('#save');
new IntersectionObserver((entries, obs) => {
  entries.forEach(e => {
    if (e.isIntersecting) { saveSec.classList.add('in'); setTimeout(burst, 900); obs.disconnect(); }
  });
}, { threshold: 0.45 }).observe(saveSec);

$$('.card').forEach((card, i) => {
  new IntersectionObserver((entries, obs) => {
    entries.forEach(e => {
      if (e.isIntersecting) { setTimeout(() => card.classList.add('show'), i * 160); obs.disconnect(); }
    });
  }, { threshold: 0.2 }).observe(card);
});

/* ========== 6. Torn-paper edge at bottom of events ========== */
(function tornEdge() {
  const ev = $('#events');
  const pts = ['0 0', '100% 0'];
  for (let x = 100; x >= 0; x -= 1.1) pts.push(`${x}% calc(100% - ${(Math.random() * 16).toFixed(1)}px)`);
  pts.push('0 100%');
  ev.style.clipPath = `polygon(${pts.join(',')})`;
})();

/* ========== 7. Add to calendar (.ics download) ========== */
$('#ics').addEventListener('click', e => {
  e.preventDefault();
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT',
    'SUMMARY:Aditi & Rahul Wedding', 'DTSTART:20261011T200000', 'DTEND:20261011T230000',
    'LOCATION:Sharma Residence, Jaipur', 'END:VEVENT', 'END:VCALENDAR'
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'wedding.ics';
  a.click();
});
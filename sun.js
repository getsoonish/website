/* The app's own sun (Soonish 1.0.4), for the top of the home, Features and Support pages: the light a
   resting sun gives off, the small light that flies into it from the check circle, and the burst when it
   rises, with the page dimming just before it. The four drawings are the app's shaders
   (SunBurst.metal), word for word where the two languages allow, so the page and the app match.
   Nothing here loads from anywhere else. Without WebGL the page keeps its plain glow. */
(() => {
  const HEAD = `precision highp float; uniform vec2 px; uniform float dpr;
    float sat(float x) { return clamp(x, 0.0, 1.0); }
    float ss(float a, float b, float x) { float t = sat((x - a) / (b - a)); return t * t * (3.0 - 2.0 * t); }
    float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    float noise(float x, float per) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(hash(mod(i + per * 8.0, per)), hash(mod(i + 1.0 + per * 8.0, per)), f); }
    float turnNoise(float x, float y, float per) { float i = floor(y), f = fract(y); f = f * f * (3.0 - 2.0 * f);
      return mix(noise(x + mod(i * 7.31 + 700.0, per), per), noise(x + mod((i + 1.0) * 7.31 + 700.0, per), per), f); }
    vec2 here() { return vec2(gl_FragCoord.x, px.y - gl_FragCoord.y) / dpr; }\n`;
  const BURST = `uniform vec2 sun; uniform float r; uniform float t;
    float rays, bloom, wash, flash, on, d;
    void light(vec2 p) {
      vec2 q = (p - sun) / r; d = length(q); float k = atan(q.y, q.x) / 6.2831853;
      float rise = ss(0.0, 0.16, t), reach = 1.0 - pow(1.0 - sat(t / 1.15), 3.0), fade = 1.0 - ss(1.35, 3.1, t);
      float g = (t - 0.17) / 0.17; flash = exp(-g * g); on = rise * fade;
      float w = noise(k * 19.0 + t * 0.12 + 1.0, 19.0), m = noise(k * 43.0 - t * 0.18 + 2.0, 43.0), f = noise(k * 110.0 + t * 0.26 + 3.0, 110.0);
      float shafts = 0.10 + ss(0.30, 0.92, w) * 0.62 + ss(0.45, 0.98, m) * 0.48 * (0.55 + 0.45 * w) + ss(0.55, 1.0, f) * 0.24 * (0.5 + 0.5 * w);
      float len = (1.6 + 16.0 * reach) * (0.62 + 0.48 * noise(k * 23.0 + 3.0, 23.0));
      float body = exp(-max(d - 1.0, 0.0) / (5.2 + 2.0 * reach));
      rays = shafts * (1.0 - ss(len * 0.25, len, d)) * ss(0.92, 1.5, d) * (0.30 + 0.70 * body) * on;
      float o = max(d - 1.0, 0.0);
      bloom = (0.95 * exp(-o / (0.42 + 0.5 * flash)) + 0.42 * exp(-o / 2.1)) * on + flash * 0.55 * exp(-o / 1.7);
      wash = 0.30 * on * exp(-d / 11.0);
    }\n`;
  const SHADE = HEAD + BURST + `void main() {
      light(here()); float dim = ss(-0.38, 0.06, t) * (1.0 - ss(1.35, 2.85, t));
      vec3 dark = vec3(0.66, 0.51, 0.41), lit = vec3(1.0, 0.965, 0.86);
      vec3 shade = mix(dark, lit, sat(rays * 1.45 + bloom * 0.95 + wash * 0.5));
      shade = mix(shade, vec3(1.0), 1.0 - ss(0.86, 0.98, d));
      gl_FragColor = vec4(mix(vec3(1.0), shade, dim * (0.80 + 0.20 * ss(2.0, 16.0, d))), 1.0); }`;
  const LIGHT = HEAD + BURST + `void main() {
      light(here()); vec3 gold = vec3(1.0, 0.74, 0.38), white = vec3(1.0, 0.97, 0.88);
      vec3 c = gold * (rays * 0.13 + wash * 0.05) + white * pow(max(rays, 0.0), 1.7) * 0.20;
      c += mix(gold, white, sat(1.7 - d * 0.45)) * bloom * 0.20;
      float disc = 1.0 - ss(0.98, 1.02, d);
      c = mix(c, white * ((0.30 * flash + 0.10 * on) * (1.0 - ss(0.4, 1.0, d)) + 0.14 * flash), disc);
      c = min(c, vec3(1.0)); gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }`;
  const REST = HEAD + `uniform float r; uniform float power; uniform float low; uniform float t; uniform float ground;
    void main() {
      vec2 size = px / dpr, p = here(), q = (p - size * 0.5) / r;
      float d = length(q), o = max(d - 0.985, 0.0);
      vec2 w = vec2(q.x * mix(1.0, 0.72, low), q.y * mix(1.0, 1.22, low)); float far = max(length(w) - 0.9, 0.0);
      float k = atan(q.y, q.x) / 6.2831853;
      float air = noise(k * 7.0 + t * 0.10 - o * 0.5, 7.0) * 0.6 + noise(k * 15.0 - t * 0.16 - o * 0.9 + 3.0, 15.0) * 0.4;
      float breath = 0.5 + 0.5 * sin(t * 0.95 + 0.9 * sin(t * 0.37)), side = turnNoise(k * 3.0, t * 0.30, 3.0);
      float near = mix(0.90, 1.10, air) * mix(0.74, 1.20, breath) * mix(0.84, 1.16, side);
      float a = 0.46 * exp(-o / 0.13) + 0.44 * exp(-o / (0.50 * near)) * near + 0.26 * exp(-far / (1.5 * mix(0.88, 1.10, breath)));
      float edge = size.x * 0.5 / r; a *= 1.0 - ss(edge * 0.45, edge, d);
      vec3 hot = vec3(1.0, 0.92, 0.66), gold = vec3(1.0, 0.85, 0.50), warm = mix(vec3(1.0, 0.86, 0.60), vec3(1.0, 0.70, 0.44), low);
      vec3 c = mix(warm, gold, exp(-o / 0.75)); c = mix(c, hot, exp(-o / 0.12));
      float inside = 1.0 - ss(0.985, 1.01, d); a = mix(a, 0.08 + 0.66 * ss(0.62, 0.99, d), inside); c = mix(c, hot, inside);
      float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      a = sat(a * power + grain / 160.0 * step(0.004, a * power)) * (1.0 - ss(ground - 10.0, ground + 3.0, p.y));
      gl_FragColor = vec4(c * a, a); }`;
  const MOTE = HEAD + `uniform vec2 from; uniform vec2 to; uniform vec2 sun; uniform float horizon; uniform float raw; uniform float r;
    float ease(float x) { x = sat(x); return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }
    void main() {
      vec2 p = here(), span = to - from; float len = max(length(span), 1.0); vec2 dir = span / len, side = vec2(-dir.y, dir.x), rel = p - from;
      float along = dot(rel, dir), across = dot(rel, side);
      if (abs(across) > 90.0 || along < -70.0 || along > len + 90.0) { gl_FragColor = vec4(0.0); return; }
      float head = ease(raw) * len, live = sat(raw / 0.05) * (1.0 - ss(0.93, 1.02, raw)), flick = 0.94 + 0.06 * sin(raw * 70.0) * sin(raw * 37.0);
      float d = length(vec2(along - head, across)), core = exp(-(d / 3.6) * (d / 3.6)) * 1.3, bloom = exp(-d / 5.5) * 0.85 + exp(-d / 17.0) * 0.26;
      float back = max(head - ease(raw - 0.15) * len, 1.0), u = (head - along) / back, width = mix(4.2, 0.7, sat(u));
      float tail = (u > 0.0 && u < 1.0) ? pow(1.0 - u, 1.7) * exp(-(across / width) * (across / width)) * sat(back / 26.0) : 0.0;
      float hot = (core + tail * 0.75 * (1.0 - u)) * live * flick, glow = (bloom + tail * 0.75) * live * flick;
      for (int i = 0; i < 16; i++) {
        float fi = float(i), f = 0.07 + 0.86 * (fi + hash(fi + 3.0) * 0.8) / 16.0;
        float when = f < 0.5 ? pow(f / 4.0, 1.0 / 3.0) : 1.0 - pow(2.0 * (1.0 - f), 1.0 / 3.0) / 2.0;
        float age = (raw - when) / (0.26 + 0.28 * hash(fi + 11.0));
        if (age <= 0.0 || age >= 1.0) continue;
        float gd = length(vec2(along, across) - vec2(f * len, (hash(fi + 21.0) - 0.5) * 15.0)), size = 0.8 + hash(fi + 31.0);
        float shine = pow(1.0 - age, 1.4) * (0.6 + 0.4 * sin(raw * 46.0 + fi * 2.4)), point = exp(-(gd / size) * (gd / size)) + 0.30 * exp(-gd / (size * 2.4));
        hot += point * shine * 0.7; glow += point * shine * 0.8;
      }
      float take = sat((raw - 0.94) / 0.50);
      if (take > 0.0 && take < 1.0) { float e = length(p - sun);
        glow += 0.9 * sin(take * 3.14159) * (1.0 - take) * exp(-max(e - r, 0.0) / 9.0) * ss(r - 3.0, r + 1.0, e) * (1.0 - ss(horizon - 7.0, horizon + 1.0, p.y)); }
      float a = sat(glow + hot); gl_FragColor = vec4(mix(vec3(1.0, 0.70, 0.26), vec3(1.0, 0.985, 0.92), sat(hot * 1.15)) * a, a); }`;

  /** One drawing on its own canvas. `set` takes the numbers by name and draws a frame. */
  function layer(source, canvas, dpr) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, source]].forEach(([kind, code]) => {
      const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(prog, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('sun:', gl.getShaderInfoLog(s));
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const at = {};
    return {
      size(w, h) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); },
      set(v) {
        const all = { ...v, px: [canvas.width, canvas.height], dpr };
        for (const k in all) {
          const u = k in at ? at[k] : (at[k] = gl.getUniformLocation(prog, k));
          if (Array.isArray(all[k])) gl.uniform2f(u, all[k][0], all[k][1]); else gl.uniform1f(u, all[k]);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      end() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); canvas.remove(); }
    };
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sharp = most => Math.min(devicePixelRatio || 1, most);
  const cover = blend => {
    const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `position:fixed;left:0;top:0;width:${innerWidth}px;height:${innerHeight}px;pointer-events:none;z-index:40;mix-blend-mode:${blend}`;
    return c;
  };

  /** The light around a sun. `el` is centered on it and `radius` gives its size now. */
  function rest(el, radius) {
    const canvas = document.createElement('canvas'), l = layer(REST, canvas, sharp(2));
    if (!l) return null;
    canvas.style.cssText = 'position:absolute;pointer-events:none;max-width:none';
    el.prepend(canvas); el.classList.add('live');   // under the disc, as in the app, so its amber edge stays
    let r = 0, climbed = 0, ground = 1e4, seen = true, last = 0;
    const draw = now => {
      const n = radius();
      if (n !== r) { r = n; const s = r * 16; l.size(s, s); canvas.style.width = canvas.style.height = s + 'px'; canvas.style.left = canvas.style.top = `calc(50% - ${s / 2}px)`; }
      const t = still ? 0 : now / 1000 % 7000;
      l.set({ r, t, low: 1 - climbed, ground: r * 8 + ground, power: (0.72 + 0.28 * climbed) * (0.95 + 0.05 * Math.sin(t * 0.7) + 0.02 * Math.sin(t * 1.9)) });
    };
    // Twenty times a second is plenty for something this slow, and none at all out of sight.
    if (!still) {
      if ('IntersectionObserver' in window) new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(el);
      const tick = n => { if (seen && n - last > 48) { last = n; draw(n); } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    return { rise(to, below) { climbed = to; ground = below; draw(performance.now()); } };
  }

  /** The page dims, light breaks from the sun and fades. `where` gives the sun's center and radius now. */
  function burst(where) {
    if (still) return;
    const plus = window.CSS && CSS.supports('mix-blend-mode', 'plus-lighter') ? 'plus-lighter' : 'screen';
    const a = cover('multiply'), b = cover(plus), scale = sharp(1.5), shade = layer(SHADE, a, scale), light = layer(LIGHT, b, scale);
    if (!shade || !light) return;
    // Laid on the page rather than the window, and a little taller, so the dimming runs on behind Safari's
    // see-through bar instead of stopping in a line above it, and stays with the sun if you scroll.
    const top = scrollY, tall = innerHeight + 220;
    [a, b].forEach(c => { c.style.position = 'absolute'; c.style.top = top + 'px'; c.style.height = tall + 'px'; });
    shade.size(innerWidth, tall); light.size(innerWidth, tall);
    const start = performance.now(); let on = false;
    const step = n => {
      const t = Math.max(0, n - start) / 1000 - 0.38, s = where(), v = { sun: [s.x, s.y + scrollY - top], r: s.r, t };
      shade.set(v); light.set(v);
      if (!on) { on = true; document.body.append(a, b); }
      if (t < 3.2) requestAnimationFrame(step); else { shade.end(); light.end(); }
    };
    requestAnimationFrame(step);
  }

  /** A small light from the check circle into the sun, landing after 0.9 seconds. */
  function mote(v, landed) {
    const c = cover('normal'), l = still ? null : layer(MOTE, c, sharp(2));
    if (!l) { landed(); return; }
    l.size(innerWidth, innerHeight); document.body.append(c);
    const start = performance.now(); let done = false;
    const step = n => {
      const raw = Math.max(0, n - start) / 900; l.set({ ...v, raw });
      if (raw >= 1 && !done) { done = true; landed(); }
      if (raw < 1.5) requestAnimationFrame(step); else l.end();
    };
    requestAnimationFrame(step);
  }
  window.SoonishSun = { rest, burst, mote, still };
})();

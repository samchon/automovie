/**
 * Analytical cubic/quartic polynomial root finders and bracketed Newton-bisection
 * refinement for Ruckig third-order Step 1 and Step 2 trajectory synthesis.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/roots.hpp:59-395 (MIT).
 * Uses strictly stack-local arrays with zero module-level mutable state.
 */

const EPSILON = Number.EPSILON;
const COS120 = -0.5;
const SIN120 = 0.866025403784438646764;
export const RUCKIG_ROOT_TOLERANCE = 1e-14;

/** Return sorted non-negative real roots of `a x^3 + b x^2 + c x + d = 0`. */
export function solveCubic(a: number, b: number, c: number, d: number): number[] {
  const roots: number[] = [];
  const push = (value: number): void => {
    if (value >= 0) roots.push(value);
  };

  if (Math.abs(d) < EPSILON) {
    push(0);
    d = c;
    c = b;
    b = a;
    a = 0;
  }

  if (Math.abs(a) < EPSILON) {
    if (Math.abs(b) < EPSILON) {
      if (Math.abs(c) > EPSILON) push(-d / c);
    } else {
      const discriminant = c * c - 4 * b * d;
      if (discriminant >= 0) {
        const inv2b = 1 / (2 * b);
        const y = Math.sqrt(discriminant);
        push((-c + y) * inv2b);
        push((-c - y) * inv2b);
      }
    }
  } else {
    const inva = 1 / a;
    const invaa = inva * inva;
    const bb = b * b;
    const bover3a = (b * inva) / 3;
    const p = (a * c - bb / 3) * invaa;
    const halfq = ((2 * bb * b - 9 * a * b * c + 27 * a * a * d) / 54) * invaa * inva;
    const yy = (p * p * p) / 27 + halfq * halfq;

    if (yy > EPSILON) {
      const y = Math.sqrt(yy);
      const uuu = -halfq + y;
      const vvv = -halfq - y;
      const www = Math.abs(uuu) > Math.abs(vvv) ? uuu : vvv;
      const w = Math.cbrt(www);
      push(w - p / (3 * w) - bover3a);
    } else if (yy < -EPSILON) {
      const x = -halfq;
      const y = Math.sqrt(-yy);
      let theta: number;
      let r: number;
      if (Math.abs(x) > EPSILON) {
        theta = x > 0 ? Math.atan(y / x) : Math.atan(y / x) + Math.PI;
        r = Math.sqrt(x * x - yy);
      } else {
        theta = Math.PI / 2;
        r = y;
      }
      theta /= 3;
      r = 2 * Math.cbrt(r);
      const ux = Math.cos(theta) * r;
      const uyi = Math.sin(theta) * r;
      push(ux - bover3a);
      push(ux * COS120 - uyi * SIN120 - bover3a);
      push(ux * COS120 + uyi * SIN120 - bover3a);
    } else {
      const w = 2 * Math.cbrt(-halfq);
      push(w - bover3a);
      push(w * COS120 - bover3a);
    }
  }

  roots.sort((x, y) => x - y);
  return roots;
}

function solveResolvent(x: [number, number, number], a: number, b: number, c: number): number {
  a /= 3;
  const a2 = a * a;
  let q = a2 - b / 3;
  const r = (a * (2 * a2 - b) + c) / 2;
  const r2 = r * r;
  const q3 = q * q * q;

  if (r2 < q3) {
    const qsqrt = Math.sqrt(q);
    const t = Math.min(Math.max(r / (q * qsqrt), -1), 1);
    q = -2 * qsqrt;
    const theta = Math.acos(t) / 3;
    const ux = Math.cos(theta) * q;
    const uyi = Math.sin(theta) * q;
    x[0] = ux - a;
    x[1] = ux * COS120 - uyi * SIN120 - a;
    x[2] = ux * COS120 + uyi * SIN120 - a;
    return 3;
  }

  let A = -Math.cbrt(Math.abs(r) + Math.sqrt(r2 - q3));
  if (r < 0) A = -A;
  const B = A === 0 ? 0 : q / A;

  x[0] = A + B - a;
  x[1] = -(A + B) / 2 - a;
  x[2] = (Math.sqrt(3) * (A - B)) / 2;
  if (Math.abs(x[2]) < EPSILON) {
    x[2] = x[1];
    return 2;
  }
  return 1;
}

/** Return sorted non-negative real roots of `x^4 + a x^3 + b x^2 + c x + d = 0`. */
export function solveQuarticMonic(a: number, b: number, c: number, d: number): number[] {
  const roots: number[] = [];
  const push = (value: number): void => {
    if (value >= 0) roots.push(value);
  };

  if (Math.abs(d) < EPSILON) {
    if (Math.abs(c) < EPSILON) {
      push(0);
      const D = a * a - 4 * b;
      if (Math.abs(D) < EPSILON) {
        push(-a / 2);
      } else if (D > 0) {
        const sqrtD = Math.sqrt(D);
        push((-a - sqrtD) / 2);
        push((-a + sqrtD) / 2);
      }
      roots.sort((x, y) => x - y);
      return roots;
    }
    if (Math.abs(a) < EPSILON && Math.abs(b) < EPSILON) {
      push(0);
      push(-Math.cbrt(c));
      roots.sort((x, y) => x - y);
      return roots;
    }
  }

  const a3 = -b;
  const b3 = a * c - 4 * d;
  const c3 = -a * a * d - c * c + 4 * b * d;
  const x3: [number, number, number] = [0, 0, 0];
  const numberZeroes = solveResolvent(x3, a3, b3, c3);

  let y = x3[0];
  if (numberZeroes !== 1) {
    if (Math.abs(x3[1]) > Math.abs(y)) y = x3[1];
    if (Math.abs(x3[2]) > Math.abs(y)) y = x3[2];
  }

  let q1: number;
  let q2: number;
  let p1: number;
  let p2: number;

  let D = y * y - 4 * d;
  if (Math.abs(D) < EPSILON) {
    q1 = y / 2;
    q2 = q1;
    D = a * a - 4 * (b - y);
    if (Math.abs(D) < EPSILON) {
      p1 = a / 2;
      p2 = p1;
    } else {
      const sqrtD = Math.sqrt(D);
      p1 = (a + sqrtD) / 2;
      p2 = (a - sqrtD) / 2;
    }
  } else {
    const sqrtD = Math.sqrt(D);
    q1 = (y + sqrtD) / 2;
    q2 = (y - sqrtD) / 2;
    p1 = (a * q1 - c) / (q1 - q2);
    p2 = (c - a * q2) / (q1 - q2);
  }

  const eps = 16 * EPSILON;
  D = p1 * p1 - 4 * q1;
  if (Math.abs(D) < eps) {
    push(-p1 / 2);
  } else if (D > 0) {
    const sqrtD = Math.sqrt(D);
    push((-p1 - sqrtD) / 2);
    push((-p1 + sqrtD) / 2);
  }

  D = p2 * p2 - 4 * q2;
  if (Math.abs(D) < eps) {
    push(-p2 / 2);
  } else if (D > 0) {
    const sqrtD = Math.sqrt(D);
    push((-p2 - sqrtD) / 2);
    push((-p2 + sqrtD) / 2);
  }

  roots.sort((x, y) => x - y);
  return roots;
}

/** Evaluate polynomial `p[0] x^(n-1) + ... + p[n-1]` at `x`. */
export function polyEval(p: readonly number[], x: number): number {
  const n = p.length;
  if (n === 0) return 0;
  if (Math.abs(x) < EPSILON) return p[n - 1]!;
  if (x === 1) {
    let sum = 0;
    for (let i = n - 1; i >= 0; --i) sum += p[i]!;
    return sum;
  }
  let xn = 1;
  let value = 0;
  for (let i = n - 1; i >= 0; --i) {
    value += p[i]! * xn;
    xn *= x;
  }
  return value;
}

/** Differentiate polynomial coefficients in descending degree order. */
export function polyDerivative(coeffs: readonly number[]): number[] {
  const n = coeffs.length;
  const deriv = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; ++i) deriv[i] = (n - 1 - i) * coeffs[i]!;
  return deriv;
}

/** Differentiate a monic polynomial and normalize to a monic derivative. */
export function polyMonicDerivative(monicCoeffs: readonly number[]): number[] {
  const n = monicCoeffs.length;
  const deriv = new Array<number>(n - 1);
  deriv[0] = 1;
  for (let i = 1; i < n - 1; ++i)
    deriv[i] = ((n - 1 - i) * monicCoeffs[i]!) / (n - 1);
  return deriv;
}

/** Bracketed Newton-bisection root finder on `[l, h]` with opposite endpoint signs. */
export function shrinkInterval(p: readonly number[], l: number, h: number, maxIts = 128): number {
  const fl = polyEval(p, l);
  const fh = polyEval(p, h);
  if (fl === 0) return l;
  if (fh === 0) return h;
  if (fl > 0) {
    const tmp = l;
    l = h;
    h = tmp;
  }
  let rts = (l + h) / 2;
  let dxold = Math.abs(h - l);
  let dx = dxold;
  const deriv = polyDerivative(p);
  let f = polyEval(p, rts);
  let df = polyEval(deriv, rts);
  for (let j = 0; j < maxIts; ++j) {
    if (((rts - h) * df - f) * ((rts - l) * df - f) > 0 || Math.abs(2 * f) > Math.abs(dxold * df)) {
      dxold = dx;
      dx = (h - l) / 2;
      rts = l + dx;
      if (l === rts) break;
    } else {
      dxold = dx;
      dx = f / df;
      const temp = rts;
      rts -= dx;
      if (temp === rts) break;
    }
    if (Math.abs(dx) < RUCKIG_ROOT_TOLERANCE) break;
    f = polyEval(p, rts);
    df = polyEval(deriv, rts);
    if (f < 0) l = rts;
    else h = rts;
  }
  return rts;
}

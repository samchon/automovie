const EPSILON = Number.EPSILON;
const COS120 = -0.5;
const SIN120 = Math.sqrt(3) / 2;

/**
 * Return sorted non-negative real roots of `a x^3 + b x^2 + c x + d = 0`.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/roots.hpp:59-139 (MIT).
 */
export function solveRuckigCubic(a: number, b: number, c: number, d: number): number[] {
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
      if (Math.abs(w) > EPSILON) push(w - p / (3 * w) - bover3a);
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

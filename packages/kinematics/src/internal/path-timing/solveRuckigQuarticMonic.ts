const EPSILON = Number.EPSILON;
const COS120 = -0.5;
const SIN120 = Math.sqrt(3) / 2;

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

/**
 * Return sorted non-negative real roots of `x^4 + a x^3 + b x^2 + c x + d = 0`.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/roots.hpp:141-255 (MIT).
 */
export function solveRuckigQuarticMonic(a: number, b: number, c: number, d: number): number[] {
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
    } else if (D > 0) {
      const sqrtD = Math.sqrt(D);
      p1 = (a + sqrtD) / 2;
      p2 = (a - sqrtD) / 2;
    } else {
      return roots;
    }
  } else if (D > 0) {
    const sqrtD = Math.sqrt(D);
    q1 = (y + sqrtD) / 2;
    q2 = (y - sqrtD) / 2;
    if (Math.abs(q1 - q2) <= EPSILON) return roots;
    p1 = (a * q1 - c) / (q1 - q2);
    p2 = (c - a * q2) / (q1 - q2);
  } else {
    return roots;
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

const EPSILON = Number.EPSILON;

/**
 * Evaluate polynomial `p[0] x^(n-1) + ... + p[n-1]` at `x`.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/roots.hpp:265-285 (MIT).
 */
export function evaluateRuckigPolynomial(p: readonly number[], x: number): number {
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

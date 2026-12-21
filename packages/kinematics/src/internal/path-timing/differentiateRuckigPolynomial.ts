/**
 * Differentiate polynomial coefficients in descending degree order.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/roots.hpp:287-298 (MIT).
 */
export function differentiateRuckigPolynomial(coeffs: readonly number[]): number[] {
  const n = coeffs.length;
  const deriv = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; ++i) deriv[i] = (n - 1 - i) * coeffs[i]!;
  return deriv;
}

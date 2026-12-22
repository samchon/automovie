/**
 * Differentiate a monic polynomial and normalize to a monic derivative.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/roots.hpp:300-313 (MIT).
 */
export function differentiateRuckigMonicPolynomial(monicCoeffs: readonly number[]): number[] {
  const n = monicCoeffs.length;
  const deriv = new Array<number>(n - 1);
  deriv[0] = 1;
  for (let i = 1; i < n - 1; ++i)
    deriv[i] = ((n - 1 - i) * monicCoeffs[i]!) / (n - 1);
  return deriv;
}

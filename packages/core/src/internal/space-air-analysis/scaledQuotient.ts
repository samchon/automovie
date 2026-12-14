/*
 * `factor * numerator / denominator`, multiplied first.
 *
 * A finite product past binary64 would read as an infinity although the
 * quotient can be in range, so the division goes first in that case. Ordinary
 * products keep the multiply-first rounding.
 */
export function scaledQuotient(
  factor: number,
  numerator: number,
  denominator: number,
): number {
  const product: number = factor * numerator;
  return Math.abs(product) !== Infinity
    ? product / denominator
    : factor * (numerator / denominator);
}

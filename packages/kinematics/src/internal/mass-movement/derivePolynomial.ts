/** Give the rate of a polynomial whose coefficients begin at the lowest order. */
export function derivePolynomial(coefficients: readonly number[]): number[] {
  return coefficients.length > 1
    ? coefficients.slice(1).map((one, order) => one * (order + 1))
    : [0];
}

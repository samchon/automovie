/** Whether a polynomial keeps one value. */
export function isConstantPolynomial(coefficients: readonly number[]): boolean {
  return coefficients.every((one, order) => order === 0 || one === 0);
}

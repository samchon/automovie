/** Differentiate descending polynomial coefficients. */
export function deriveMotionTransferPolynomial(
  coefficients: readonly number[],
): number[] {
  const degree = coefficients.length - 1;
  return coefficients.slice(0, -1).map((value, i) => (degree - i) * value);
}

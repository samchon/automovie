/** Evaluate descending polynomial coefficients in Horner form. */
export function evaluateMotionTransferPolynomial(
  coefficients: readonly number[],
  x: number,
): number {
  return coefficients.reduce(
    (value, coefficient) => value * x + coefficient,
    0,
  );
}

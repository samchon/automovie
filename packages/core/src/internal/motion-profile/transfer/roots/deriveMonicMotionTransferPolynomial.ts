import { deriveMotionTransferPolynomial } from "./deriveMotionTransferPolynomial";

/** Differentiate a monic polynomial and divide by the original degree. */
export function deriveMonicMotionTransferPolynomial(
  coefficients: readonly number[],
): number[] {
  return deriveMotionTransferPolynomial(coefficients).map(
    (value) => value / (coefficients.length - 1),
  );
}

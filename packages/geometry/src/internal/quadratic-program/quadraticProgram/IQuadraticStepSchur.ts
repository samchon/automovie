/**
 * Normalized Hessian diagonal and denominator of one step's Schur reduction.
 */
export interface IQuadraticStepSchur {
  normalizedHessian: Float64Array;
  denominator: number;
}

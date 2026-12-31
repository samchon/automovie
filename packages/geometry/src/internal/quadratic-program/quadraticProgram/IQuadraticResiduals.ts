/** Solve-local residuals and the Hessian product of one iterate. */
export interface IQuadraticResiduals {
  rx: Float64Array;
  rz: Float64Array;
  px: Float64Array;
}

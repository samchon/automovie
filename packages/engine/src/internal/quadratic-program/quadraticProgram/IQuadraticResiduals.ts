/** Solve-local residuals and compensated accumulation slots. */
export interface IQuadraticResiduals {
  gradient: Float64Array;
  constraints: Float64Array;
  rx: Float64Array;
  rz: Float64Array;
  px: Float64Array;
  dots: Float64Array;
  metrics: Float64Array;
}

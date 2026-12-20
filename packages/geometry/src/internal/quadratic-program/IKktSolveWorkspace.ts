/** Reusable buffers for one synchronous KKT solve and its refinement. */
export interface IKktSolveWorkspace {
  permuted: Float64Array;
  error: Float64Array;
  sumsHigh: Float64Array;
  sumsLow: Float64Array;
  pair: Float64Array;
  first: Float64Array;
  second: Float64Array;
}

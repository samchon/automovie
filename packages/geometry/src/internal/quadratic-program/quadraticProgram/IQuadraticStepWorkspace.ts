import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";


/** Storage for one solve's affine and combined steps. */
export interface IQuadraticStepWorkspace {
  rhs: Float64Array;
  offset: Float64Array;
  pair: Float64Array;
  sum: Float64Array;
  normalizedHessian: Float64Array;
  direction: IAutoMovieQuadraticState;
}

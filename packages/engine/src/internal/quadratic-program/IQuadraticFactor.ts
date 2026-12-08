import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import type { IQuadraticIterationFactor } from "./IQuadraticIterationFactor";

/** A bound KKT factor with snapshot and solve-local refactor paths. */
export interface IQuadraticFactor extends IAutoMovieCreateQuadraticFactor.IResult {
  /** Prepare one interior solve's reusable factor and Newton destinations. */
  readonly prepareIteration: () => IQuadraticIterationFactor;
}

import type { IAutoMovieQuadraticConicProgram } from "@automovie/interface";

import type { IQuadraticEdge } from "./IQuadraticEdge";

/** Conic data with optional off-diagonal Hessian entries. */
export interface IQuadraticData extends IAutoMovieQuadraticConicProgram {
  edges?: readonly IQuadraticEdge[];
}


import type { IQuadraticEdge } from "./IQuadraticEdge";
import type { IAutoMovieQuadraticConicProgram } from "../../math/algebra/IAutoMovieQuadraticConicProgram";

/** Conic data with optional off-diagonal Hessian entries. */
export interface IQuadraticData extends IAutoMovieQuadraticConicProgram {
  edges?: readonly IQuadraticEdge[];
}

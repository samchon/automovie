import type { IAutoMovieQuadraticConicProgram } from "../../math/algebra/IAutoMovieQuadraticConicProgram";
import type { IQuadraticEdge } from "./IQuadraticEdge";

/** Conic data with optional off-diagonal Hessian entries. */
export interface IQuadraticData extends IAutoMovieQuadraticConicProgram {
  edges?: readonly IQuadraticEdge[];
}

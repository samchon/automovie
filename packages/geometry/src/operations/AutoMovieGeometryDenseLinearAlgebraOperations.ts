import { prepareDenseSolver as internalPrepareDenseSolver } from "../internal/dense-linear-algebra/prepareDenseSolver";
import { solveDenseSystem as internalSolveDenseSystem } from "../internal/dense-linear-algebra/solveDenseSystem";

/** Shared dense linear algebra operations. */
export namespace AutoMovieGeometryDenseLinearAlgebraOperations {
  export const prepareDenseSolver = internalPrepareDenseSolver;
  export const solveDenseSystem = internalSolveDenseSystem;
}

import { prepareBasisGramFactor as internalPrepareBasisGramFactor } from "../internal/dense-linear-algebra/prepareBasisGramFactor";
import { prepareDenseSolver as internalPrepareDenseSolver } from "../internal/dense-linear-algebra/prepareDenseSolver";
import { solveDenseSystem as internalSolveDenseSystem } from "../internal/dense-linear-algebra/solveDenseSystem";
import { solveRidgeCrossBasisTransfer as internalSolveRidgeCrossBasisTransfer } from "../internal/dense-linear-algebra/solveRidgeCrossBasisTransfer";

/** Shared dense linear algebra operations. */
export namespace AutoMovieGeometryDenseLinearAlgebraOperations {
  /**
   * Compute the upper-triangular `cols x cols` Gram factor `R` satisfying
   * `R^T R = B^T B` via thin Householder QR in float64.
   *
   * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
   * `gnm/shape/gnm_utils.py:329-378`.
   */
  export const prepareBasisGramFactor = internalPrepareBasisGramFactor;
  export const prepareDenseSolver = internalPrepareDenseSolver;
  export const solveDenseSystem = internalSolveDenseSystem;
  /**
   * Solve the ridge-regularized cross-basis transfer
   * `(T^T T + lambda I) M = T^T S` in float64 via dense Cholesky, returning
   * `null` if the regularized system is not positive definite.
   *
   * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
   * `gnm/openxr_to_pca/expression_basis_conversion.py:24-47`.
   */
  export const solveRidgeCrossBasisTransfer = internalSolveRidgeCrossBasisTransfer;
}

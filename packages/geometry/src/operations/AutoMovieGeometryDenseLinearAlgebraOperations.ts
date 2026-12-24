import type { IIncrementalLdlAddResult as internalIIncrementalLdlAddResult } from "../internal/dense-linear-algebra/IIncrementalLdlAddResult";
import type { IIncrementalLdlFactor as internalIIncrementalLdlFactor } from "../internal/dense-linear-algebra/IIncrementalLdlFactor";
import type { IIncrementalLdlOptions as internalIIncrementalLdlOptions } from "../internal/dense-linear-algebra/IIncrementalLdlOptions";
import { prepareBasisGramFactor as internalPrepareBasisGramFactor } from "../internal/dense-linear-algebra/prepareBasisGramFactor";
import { prepareDenseCholesky as internalPrepareDenseCholesky } from "../internal/dense-linear-algebra/prepareDenseCholesky";
import { prepareDenseSolver as internalPrepareDenseSolver } from "../internal/dense-linear-algebra/prepareDenseSolver";
import { prepareIncrementalLdl as internalPrepareIncrementalLdl } from "../internal/dense-linear-algebra/prepareIncrementalLdl";
import { solveDenseSystem as internalSolveDenseSystem } from "../internal/dense-linear-algebra/solveDenseSystem";
import { solveRidgeCrossBasisTransfer as internalSolveRidgeCrossBasisTransfer } from "../internal/dense-linear-algebra/solveRidgeCrossBasisTransfer";

/** Shared dense linear algebra operations. */
export namespace AutoMovieGeometryDenseLinearAlgebraOperations {
  export type IIncrementalLdlAddResult = internalIIncrementalLdlAddResult;
  export type IIncrementalLdlFactor = internalIIncrementalLdlFactor;
  export type IIncrementalLdlOptions = internalIIncrementalLdlOptions;
  /**
   * Compute the upper-triangular `cols x cols` Gram factor `R` satisfying
   * `R^T R = B^T B` via thin Householder QR in float64.
   *
   * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
   * `gnm/shape/gnm_utils.py:329-378`.
   */
  export const prepareBasisGramFactor = internalPrepareBasisGramFactor;
  /** Factor a symmetric positive-definite matrix, given by its lower triangle, or return `null`. */
  export const prepareDenseCholesky = internalPrepareDenseCholesky;
  export const prepareDenseSolver = internalPrepareDenseSolver;
  /**
   * Prepare a caller-owned incremental `L D L^T` active-set Gram factorization
   * supporting O(k^2) row addition with pivot refinement and O(k^2) Gill (1974)
   * Algorithm C1 rank-1 row removal.
   *
   * Source: `darnstrom/daqp@23adf78c95` (MIT),
   * `src/factorization.c:19-159`, `src/auxiliary.c:477-490,810-852`.
   */
  export const prepareIncrementalLdl = internalPrepareIncrementalLdl;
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

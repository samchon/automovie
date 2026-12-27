import { factorCholeskyBlock } from "./factorCholeskyBlock";
import { preparePivotGate } from "./preparePivotGate";

/**
 * Factor a symmetric positive-definite matrix plus nonnegative scalar or
 * per-coordinate diagonal damping by Cholesky decomposition `L L^T` in a flat
 * lower-triangular buffer.
 *
 * Follows Ceres Solver (`ceres-solver/ceres-solver@70d6efc7c7`, BSD-3-Clause,
 * `internal/ceres/dense_normal_cholesky_solver.cc:49-87`,
 * `internal/ceres/dense_linear_solver_test.cc:65-124`,
 * `internal/ceres/levenberg_marquardt_strategy.cc:82-95`): forming only the
 * lower triangle requires `(1/3) n^3` operations with no row swaps or per-row
 * copies. Returns `null` when a diagonal pivot is no greater than what rounding
 * leaves of zero, by the rule of `prepareDenseSolver`, so the caller may fall
 * back to partial-pivot elimination.
 *
 * @reference [Ceres Solver](https://github.com/ceres-solver/ceres-solver): the damped
 * normal equations by Cholesky
 */
export function prepareDenseCholesky(
  rows: readonly (readonly number[])[],
  damping: number | readonly number[] = 0,
  scratch?: Float64Array,
): ((right: readonly number[]) => number[]) | null {
  return factorCholeskyBlock(
    preparePivotGate(rows.length),
    rows,
    damping,
    scratch,
  );
}

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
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
  const size: number = rows.length;
  const needed: number = size * size;
  const lower: Float64Array =
    scratch !== undefined && scratch.length >= needed
      ? scratch
      : new Float64Array(needed);

  const dampingVec: readonly number[] | null =
    typeof damping === "number" ? null : damping;
  const scalarDamp: number = typeof damping === "number" ? damping : 0;
  for (let i: number = 0; i < size; ++i) {
    const add: number = dampingVec === null ? scalarDamp : dampingVec[i]!;
    const diag: number = rows[i]![i]! + add;
    // Detect the factorization's own arithmetic overflow.
    if (overflowsBinary64(diag)) return null;
  }

  const stands: (pivot: number, taken: number) => boolean =
    preparePivotGate(size);
  for (let i: number = 0; i < size; ++i) {
    const rowI: readonly number[] = rows[i]!;
    const offI: number = i * size;
    for (let j: number = 0; j < i; ++j) {
      let sum: number = rowI[j]!;
      const offJ: number = j * size;
      for (let k: number = 0; k < j; ++k)
        sum -= lower[offI + k]! * lower[offJ + k]!;
      const entry: number = sum / lower[offJ + j]!;
      // Detect the factorization's own arithmetic overflow.
      if (overflowsBinary64(entry)) return null;
      lower[offI + j] = entry;
    }
    const add: number = dampingVec === null ? scalarDamp : dampingVec[i]!;
    let diag: number = rowI[i]! + add;
    let taken: number = 0;
    for (let k: number = 0; k < i; ++k) {
      const value: number = lower[offI + k]!;
      diag -= value * value;
      taken += value * value;
    }
    if (diag <= 0 || !stands(diag, taken)) return null;
    lower[offI + i] = Math.sqrt(diag);
  }

  return (right: readonly number[]): number[] => {
    const solution: number[] = new Array<number>(size);
    // Forward solve: L y = right.
    for (let i: number = 0; i < size; ++i) {
      let sum: number = right[i]!;
      const offI: number = i * size;
      for (let j: number = 0; j < i; ++j)
        sum -= lower[offI + j]! * solution[j]!;
      solution[i] = sum / lower[offI + i]!;
    }
    // Backward solve: L^T x = y.
    for (let i: number = size - 1; i >= 0; --i) {
      let sum: number = solution[i]!;
      let idx: number = (i + 1) * size + i;
      for (let j: number = i + 1; j < size; ++j) {
        sum -= lower[idx]! * solution[j]!;
        idx += size;
      }
      solution[i] = sum / lower[i * size + i]!;
    }
    return solution;
  };
}

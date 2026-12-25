import type { IIncrementalLdlAddResult } from "./IIncrementalLdlAddResult";

/**
 * Caller-owned incremental `L D L^T` factorization of an active-set Gram matrix
 * `G = M_W M_W^T + diag(rho)` supporting O(k^2) row addition with pivot
 * refinement and O(k^2) Gill (1974) Algorithm C1 rank-1 row removal with zero
 * per-pivot allocations.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): the incremental factorization,
 * `src/factorization.c:19-159`, `src/auxiliary.c:477-490,810-852` at 23adf78c95 (MIT)
 */
export interface IIncrementalLdlFactor {
  /** Current number of active rows in the factorization. */
  readonly activeCount: number;

  /** Index of the singular pivot, or `-1` when the active set is nonsingular. */
  readonly singularIndex: number;

  /** Packed unit-lower-triangular factor `L` (row `i` starts at `i * (i + 1) / 2`). */
  readonly L: Float64Array;

  /** Diagonal pivot vector `D` (`D[0..activeCount - 1]`). */
  readonly D: Float64Array;

  /** Reset active count to zero while retaining preallocated typed arrays. */
  reset(): void;

  /**
   * Append a constraint row `m` (with optional soft-slack diagonal `rho >= 0`)
   * in O(k^2), performing DAQP pivot refinement when rounding may dominate.
   */
  addRow(
    row: readonly number[] | Float64Array,
    rho?: number,
  ): IIncrementalLdlAddResult;

  /**
   * Remove active row `index` in O(k^2) in place via Gill (1974) Algorithm C1.
   */
  removeRow(index: number): void;

  /**
   * Solve `(L D L^T) x = rhs` in O(k^2), returning `null` if singular.
   */
  solve(
    rhs: readonly number[] | Float64Array,
    out?: Float64Array,
  ): Float64Array | null;

  /**
   * Compute the singular dependency vector `p` (`p[singularIndex] = 1`,
   * `M_W^T p = 0`) when singular, or `null` when nonsingular.
   */
  singularDirection(out?: Float64Array): Float64Array | null;
}

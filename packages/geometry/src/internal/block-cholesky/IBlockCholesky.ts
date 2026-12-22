/** Cholesky factorization of symmetric matrices that share one block pattern. */
export interface IBlockCholesky {
  /**
   * Lower blocks of the matrix, dense, in one array that the caller fills and
   * clears. Only the lower triangle of a diagonal block is read.
   */
  values: Float64Array;
  /**
   * Start of block `(row, column)` in `values`, stored row-major with
   * `sizes[column]` columns. Callers pass `row >= column` in their own block
   * numbering. A pair outside the pattern has no block and gives -1.
   */
  offset(row: number, column: number): number;
  /**
   * Factor `values + diag(damping)`, with `damping` in the caller's variable
   * order. Returns -1 when positive definite, else the caller's index of the
   * first block without a positive pivot. A pivot within the rounding error of
   * its own computation is not positive. `values` stays unchanged.
   */
  factor(damping: Float64Array): number;
  /**
   * Solve with the last successful factor, in the caller's variable order. `out`
   * may be `rhs`.
   */
  solve(rhs: Float64Array, out: Float64Array): void;
}

/**
 * The numeric factors of one cone diagonal, with the matrix they factor.
 */
export interface IKktNumericFactor {
  /**
   * The entries of the matrix, its true diagonal included.
   */
  av: Float64Array;

  /**
   * The value of each stored factor entry.
   */
  lx: Float64Array;

  /**
   * The diagonal pivots.
   */
  pivots: Float64Array;

  /** Largest magnitude among the original Hessian diagonal entries. */
  maxPrimalDiagonal: number;
}

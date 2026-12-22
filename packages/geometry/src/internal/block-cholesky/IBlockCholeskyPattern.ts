/** Blocks of a symmetric matrix and the pairs of blocks that can be nonzero. */
export interface IBlockCholeskyPattern {
  /** Variables of each block. */
  sizes: readonly number[];
  /**
   * Block pairs that some row joins. The diagonal is implied. Order and
   * duplicates do not matter.
   */
  pairs: readonly (readonly [number, number])[];
}

/** Explicit allocation and transformed-cell ceilings for original-row QR. */
export interface IAutoMovieQrDesignBudget {
  /**
   * Positive safe-integer ceiling for input entries and retained
   * upper-plus-right entries, separately.
   *
   * @exclusiveMinimum 0
   */
  maxEntries: number;

  /**
   * Positive safe-integer ceiling on the transformed-cell bound m*n*(n+k)
   * for m rows, n design columns and k right sides.
   *
   * @exclusiveMinimum 0
   */
  maxWork: number;
}

/** How a joint fit ended within its pixel limit. */
export interface IAutoMovieRecoveryPixelLimitReport {
  /**
   * How far the final cost can lie above the least one within the limit, in
   * squared pixels. Holds for a map that is convex near the result.
   *
   * @minimum 0
   */
  gapPx2: number;

  /**
   * Smallest distance of an observation from the limit. Near zero, the limit
   * holds the fit back.
   *
   * @exclusiveMinimum 0
   */
  minimumSlackPx: number;
}

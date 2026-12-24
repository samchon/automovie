/**
 * Closed section represented by positive metre radii sampled at even polar
 * directions.
 *
 * Between two directions a shape-preserving cubic stays between their radii.
 */
export interface IAutoMovieSweepSectionRadial {
  /** Selects radii-by-direction evaluation. */
  type: "radial";

  /**
   * At least three positive finite metre radii at angles 2?k divided by
   * sample count, starting on the positive first axis.
   *
   * @minItems 3
   */
  radii: number[];
}

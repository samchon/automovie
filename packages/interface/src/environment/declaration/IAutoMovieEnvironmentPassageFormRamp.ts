/** A deck of one slope. */
export interface IAutoMovieEnvironmentPassageFormRamp {
  /** Discriminator. */
  type: "ramp";

  /**
   * Greatest climb for each metre along the plan; no limit when absent.
   *
   * @exclusiveMinimum 0
   */
  maximumSlope?: number;
}

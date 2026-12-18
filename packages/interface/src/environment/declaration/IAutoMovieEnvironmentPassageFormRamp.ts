/** A deck of one slope. */
export interface IAutoMovieEnvironmentPassageFormRamp {
  /** Discriminator. */
  type: "ramp";

  /**
   * Height from the deck's underside to its top, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Greatest climb for each metre along the plan; no limit when absent.
   *
   * @exclusiveMinimum 0
   */
  maximumSlope?: number;
}

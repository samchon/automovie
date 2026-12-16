/** Request the ordered plant and lift timings of an earlier gait plan. */
export interface IAutoMovieMotionLeggedFootfalls {
  /** The footfall projection. */
  readonly type: "leggedFootfalls";

  /**
   * Earlier local legged timing slot.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly timing: number;
}

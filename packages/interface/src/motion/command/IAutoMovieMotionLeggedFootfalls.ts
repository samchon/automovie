/** Request the ordered plant and lift timings of an earlier gait plan. */
export interface IAutoMovieMotionLeggedFootfalls {
  /** The footfall projection. */
  readonly type: "leggedFootfalls";

  /** Id of the earlier legged timing command. */
  readonly timing: string;
}

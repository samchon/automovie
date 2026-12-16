/** Prepare gait timing for one or more movement and footfall consumers. */
export interface IAutoMovieMotionLeggedTiming {
  /** The gait timing law. */
  readonly type: "leggedTiming";

  /** Name of the immutable timing binding. */
  readonly timing: string;
}

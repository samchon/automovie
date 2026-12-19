import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
} from "@automovie/interface";

/** One loose body's root from the second it is let go. */
export interface IRigidTrack {
  /** Its named instants, seconds since it was let go. */
  readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];

  /**
   * Its root and the root's rates at a second since it was let go, not
   * negative.
   */
  readonly at: (elapsed: number) => IAutoMovieMotionFrameSample;
}

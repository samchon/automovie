import type { IAutoMovieMotionHumanRide } from "./IAutoMovieMotionHumanRide";

/** A stride clock of one touchdown track. */
export interface IAutoMovieMotionHumanRideEquestrianSingleStride
  extends IAutoMovieMotionHumanRide.IEquestrianStride {
  /** Discriminant of the single track. */
  type: "track";

  /** Never present: a single track lists no further tracks. */
  tracks?: never;
}

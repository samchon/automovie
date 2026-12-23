import type { IAutoMovieMotionHumanRide } from "./IAutoMovieMotionHumanRide";

/**
 * A stride clock of one touchdown track.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRideEquestrianSingleStride
  extends IAutoMovieMotionHumanRide.IEquestrianStride {
  /** Discriminant of the single track. */
  type: "track";

  /** Never present: a single track lists no further tracks. */
  tracks?: never;
}

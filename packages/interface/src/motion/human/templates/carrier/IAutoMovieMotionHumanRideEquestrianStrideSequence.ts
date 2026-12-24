import type { IAutoMovieMotionHumanRide } from "./IAutoMovieMotionHumanRide";

/**
 * A stride clock of ordered tracks that change gait or lead where one ends
 * and the next begins.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRideEquestrianStrideSequence {
  /** Discriminant of the track sequence. */
  type: "sequence";

  /** The tracks in time order; they do not overlap. */
  tracks: readonly IAutoMovieMotionHumanRide.IEquestrianStride[];

  /** Never present: each track names its own cue. */
  cue?: never;

  /** Never present: each track names its own gait. */
  gait?: never;

  /** Never present: each track names its own lead. */
  lead?: never;
}

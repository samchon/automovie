import type { AutoMovieMotionHumanTimingPause } from "./AutoMovieMotionHumanTimingPause";

/**
 * A phase that lasts a named pause.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanTimingPause {
  /** Discriminator: a named pause. */
  type: "pause";

  /** The named pause. */
  pause: AutoMovieMotionHumanTimingPause;

  /** Absent from a named pause. */
  scale?: never;

  /** Absent from a named pause. */
  distance?: never;

  /** Absent from a named pause. */
  width?: never;

  /** Absent from a named pause. */
  seconds?: never;

  /** Absent from a named pause. */
  source?: never;
}

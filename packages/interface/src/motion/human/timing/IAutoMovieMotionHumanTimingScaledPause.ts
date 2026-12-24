import type { AutoMovieMotionHumanTimingPause } from "./AutoMovieMotionHumanTimingPause";

/**
 * A phase that lasts a named pause times a factor.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanTimingScaledPause {
  /** Discriminator: a scaled pause. */
  type: "scaledPause";

  /** The pause scaled. */
  pause: AutoMovieMotionHumanTimingPause;

  /**
   * The factor, in [0.5, 1.5].
   *
   * @minimum 0.5
   * @maximum 1.5
   */
  scale: number;

  /** Absent from a scaled pause. */
  distance?: never;

  /** Absent from a scaled pause. */
  width?: never;

  /** Absent from a scaled pause. */
  seconds?: never;

  /** Absent from a scaled pause. */
  source?: never;
}

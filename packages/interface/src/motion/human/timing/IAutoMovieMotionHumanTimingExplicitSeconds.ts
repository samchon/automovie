/**
 * A phase that lasts explicit seconds with their source.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanTimingExplicitSeconds {
  /** Discriminator: explicit seconds. */
  type: "seconds";

  /** The seconds. */
  seconds: number;

  /** A citation, or `provisional: <capture case name>`. */
  source: string;

  /** Absent from explicit seconds. */
  pause?: never;

  /** Absent from explicit seconds. */
  scale?: never;

  /** Absent from explicit seconds. */
  distance?: never;

  /** Absent from explicit seconds. */
  width?: never;
}

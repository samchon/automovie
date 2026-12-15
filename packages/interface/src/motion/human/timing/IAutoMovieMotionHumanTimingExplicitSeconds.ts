/** A phase that lasts explicit seconds with their source. */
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

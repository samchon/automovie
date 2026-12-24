/**
 * A straight leg, level, climbing or descending.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionFlightLegClimb {
  /** Selects a straight leg. */
  readonly type: "climb";

  /**
   * Metres flown.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /** The path's angle above level, degrees, reached smoothly. */
  readonly angle: number;

  /**
   * The speed at its end, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;
}

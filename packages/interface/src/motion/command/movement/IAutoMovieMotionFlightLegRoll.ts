/**
 * A roll about the path on a straight leg.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionFlightLegRoll {
  /** Selects a roll. */
  readonly type: "roll";

  /**
   * Metres flown through the roll.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;

  /** Degrees rolled, nonzero, positive toward the left wing. */
  readonly angle: number;

  /** How far the path runs from its axis, metres; 0 rolls on the line. */
  readonly barrel?: number;
}

/** A roll about the path on a straight leg. */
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

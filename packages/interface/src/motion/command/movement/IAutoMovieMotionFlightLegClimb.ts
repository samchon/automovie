/** A straight leg, level, climbing or descending. */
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

/** A loop or part of one in the vertical plane. */
export interface IAutoMovieMotionFlightLegLoop {
  /** Selects a loop. */
  readonly type: "loop";

  /**
   * The radius, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /** The path's turn, degrees, nonzero, positive nose up; 360 is a whole loop. */
  readonly angle: number;

  /**
   * The speed at its end, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;
}

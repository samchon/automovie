/**
 * A loop or part of one in the vertical plane.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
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

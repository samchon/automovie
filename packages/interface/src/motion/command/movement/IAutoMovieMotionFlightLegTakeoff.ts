/**
 * A ground roll, the rotation and the climb away.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionFlightLegTakeoff {
  /** Selects a take-off. */
  readonly type: "takeoff";

  /**
   * The speed the nose is raised at, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly rotate: number;

  /**
   * The nose's angle above level at lift-off, degrees.
   *
   * @exclusiveMinimum 0
   */
  readonly pitch: number;

  /**
   * Seconds the rotation takes.
   *
   * @exclusiveMinimum 0
   */
  readonly duration: number;

  /**
   * The path's angle above level after lift-off, degrees.
   *
   * @exclusiveMinimum 0
   */
  readonly climb: number;

  /** The speed at its end, metres per second, above `rotate`. */
  readonly speed: number;

  /**
   * The height gained, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly height: number;
}

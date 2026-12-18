/** A banked turn, level or climbing. */
export interface IAutoMovieMotionFlightLegTurn {
  /** Selects a turn. */
  readonly type: "turn";

  /**
   * The radius seen from above, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /** The heading's change, degrees, nonzero, positive to the left. */
  readonly angle: number;

  /** The path's angle above level, degrees; 0 when absent. */
  readonly climb?: number;

  /**
   * The speed at its end, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed: number;
}

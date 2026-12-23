/**
 * A descent flared onto the ground and the roll-out.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export interface IAutoMovieMotionFlightLegFlare {
  /** Selects a landing. */
  readonly type: "flare";

  /** The runway's height, world metres. */
  readonly ground: number;

  /**
   * The height the flare begins above the runway, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly height: number;

  /**
   * The descent's angle below level before the flare, degrees.
   *
   * @exclusiveMinimum 0
   */
  readonly descent: number;

  /**
   * The greatest sink at touchdown, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly sink: number;

  /** The nose's angle above level at touchdown, degrees. */
  readonly pitch: number;

  /**
   * The speed at touchdown, metres per second.
   *
   * @exclusiveMinimum 0
   */
  readonly touchdown: number;

  /**
   * The speed at the roll-out's end, metres per second.
   *
   * @minimum 0
   */
  readonly speed: number;
}

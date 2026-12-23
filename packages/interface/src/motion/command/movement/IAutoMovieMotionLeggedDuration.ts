/**
 * A span of authored duration.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionLeggedDuration {
  readonly type: "length";
  /**
   * Duration in film seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly seconds: number;
}

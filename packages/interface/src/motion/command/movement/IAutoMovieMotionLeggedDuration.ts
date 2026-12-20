/** A span of authored duration. */
export interface IAutoMovieMotionLeggedDuration {
  readonly type: "length";
  /**
   * Duration in film seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly seconds: number;
}

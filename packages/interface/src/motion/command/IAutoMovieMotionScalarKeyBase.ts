/** Time in seconds and value in the channel unit. */
export interface IAutoMovieMotionScalarKeyBase {
  /** Finite seconds in strictly increasing order along the keys. */
  time: number;

  /**
   * The channel's value at the key, finite, in the caller's unit (degrees for
   * an angular channel).
   */
  value: number;
}

/** An existing clock whose reads remain live. */
export interface IAutoMovieMotionHumanPreparedTiming {
  /** Use the clock supplied for this occurrence. */
  readonly type: "prepared";

  /**
   * Zero-based clock index in the current binding.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;

  /** Suppress duplicate phase events only upon reaching final publication. */
  readonly events?: "omit";
}

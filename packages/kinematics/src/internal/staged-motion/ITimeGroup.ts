/** Curves with equal times and as many passes, so that one search serves them all. */
export interface ITimeGroup {
  /** Seconds of one pass, one more than there are pieces. */
  readonly times: Float64Array;

  /** Number of passes, 1 for curves that do not come again. */
  readonly passes: number;

  /** Number of components of all its curves. */
  readonly width: number;

  /** Four numbers for each component, all components of piece 0 first. */
  readonly coefficients: Float64Array;

  /** What each component gains from one pass to the next. */
  readonly rises: Float64Array;

  /** Where each component goes in the list of values. */
  readonly slots: Int32Array;
}

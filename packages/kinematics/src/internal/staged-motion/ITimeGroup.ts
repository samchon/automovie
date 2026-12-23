/** Curves with equal times, so that one search serves them all. */
export interface ITimeGroup {
  /** Seconds, one more than there are pieces. */
  readonly times: Float64Array;

  /** Number of components of all its curves. */
  readonly width: number;

  /** Four numbers for each component, all components of piece 0 first. */
  readonly coefficients: Float64Array;

  /** Where each component goes in the list of values. */
  readonly slots: Int32Array;
}

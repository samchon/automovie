/** A bound that is a number or changes over time in cubic pieces. */
export interface IMeasureBound {
  /** Seconds at which its cubic changes. */
  readonly cuts: readonly number[];

  /**
   * Four coefficients of the cubic that holds from a second on, in seconds since it. A
   * second at which it changes is read from the right.
   */
  readonly from: (second: number) => Float64Array;
}

/** A prepared shape-preserving curve. */
export interface IMonotoneCubic {
  /** The curve at `x`. Beyond its ends a curve without a period keeps their values. */
  readonly value: (x: number) => number;

  /**
   * The derivative of the curve at `x`.
   *
   * At and beyond an end of a curve without a period it is the slope that the curve has on
   * its own side of that end. A curve through one knot has the slope 0.
   */
  readonly slope: (x: number) => number;
}

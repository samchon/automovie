/**
 * One first-order section of the slope that stands in front of the octave
 * bands, `y[n] = b0 x[n] + b1 x[n−1] − a1 y[n−1]`.
 */
export interface IRoomToneSlope {
  /** Numerator b0. */
  readonly b0: number;

  /** Numerator b1. */
  readonly b1: number;

  /** Denominator a1. */
  readonly a1: number;
}

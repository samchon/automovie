/** How far a curve can be over a span from what it is in the middle, each as a length over all its components. */
export interface ICurveSpread {
  /** In the unit of the curve. */
  readonly value: number;

  /** Of its rate, per second. */
  readonly rate: number;

  /** Of the rate of its rate, per second squared. */
  readonly bend: number;
}

/** Value and rate of every component of a curve at one second. */
export interface ICurveKnot {
  readonly second: number;
  readonly value: readonly number[];

  /** Per second. */
  readonly rate: readonly number[];
}

/** A curve at one parameter. */
export interface ICurveState {
  readonly value: readonly number[];

  /** Its rate over the parameter. */
  readonly rate: readonly number[];
}

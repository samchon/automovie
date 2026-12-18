/** A smooth function's value and gradient at one point. */
export interface ISmoothSample {
  readonly value: number;
  readonly gradient: readonly number[];
}

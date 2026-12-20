/** Bounds in seconds on the target instant minus the source instant. */
export interface ITimeConstraint {
  readonly from: number;
  readonly to: number;
  /** A pair encloses one uncertain lower limit. Omit for no lower limit. */
  readonly lower?: number | readonly [number, number];
  /** A pair encloses one uncertain upper limit. Omit for no upper limit. */
  readonly upper?: number | readonly [number, number];
}

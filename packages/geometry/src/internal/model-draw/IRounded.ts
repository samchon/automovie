/** A value, and how far rounding alone may have moved it. */
export interface IRounded {
  readonly value: number;
  readonly error: number;
}

/** Both sides of a movement at one second. */
export interface ISeam {
  /** The second. */
  readonly second: number;

  /** What moves, for a finding. */
  readonly what: string;

  /** The numbers of both sides, for a finding. */
  readonly sides: readonly number[];

  /** How far the values of both sides lie apart. */
  readonly value: number;

  /** How far rounding alone may part the values. */
  readonly valueSpan: number;

  /** How far the rates of both sides lie apart. */
  readonly rate: number;

  /** How far rounding alone may part the rates. */
  readonly rateSpan: number;
}

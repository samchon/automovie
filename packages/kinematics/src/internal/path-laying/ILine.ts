/** A number that goes evenly from one value to another over a stretch of a ground. */
export interface ILine {
  /** Metres from the begin of the way to the begin of the stretch. */
  readonly from: number;

  /** Metres to its end. */
  readonly to: number;

  /** The value at its begin. */
  readonly begin: number;

  /** The value at its end. */
  readonly end: number;
}

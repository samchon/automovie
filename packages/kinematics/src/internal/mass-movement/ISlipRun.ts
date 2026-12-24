/** A time in which a contact slides one way, seconds. */
export interface ISlipRun {
  /** Its begin and its end. */
  readonly from: number;
  readonly to: number;

  /** The first and the last second at which the slip is fast enough to have a direction. */
  readonly first: number;
  readonly last: number;
}

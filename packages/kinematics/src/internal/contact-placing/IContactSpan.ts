/** The seconds of one relation. */
export interface IContactSpan {
  /** Number of the statement. */
  readonly statement: number;

  /** Second at which it begins. */
  readonly from: number;

  /** Second at which it ends, or that of the end of the staging. */
  readonly to: number;
}

/** The time in which one leader holds. */
export interface ILeadSpan {
  /** Number of the moment at which it begins. */
  readonly from: number;

  /** Number of the moment at which it ends. */
  readonly to: number;

  /** Second of its begin. */
  readonly begin: number;

  /** Second of its end, at most that of the staging. */
  readonly end: number;
}

/** The time between two moments whose seconds need not be known. */
export interface IMomentSpan {
  /** Number of the first moment. */
  readonly from: number;

  /** Number of the last moment. */
  readonly to: number;
}

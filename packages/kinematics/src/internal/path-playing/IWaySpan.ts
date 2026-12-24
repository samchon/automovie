/** Seconds in which a way stays in one of its pieces and its progress in one of its own. */
export interface IWaySpan {
  /** Number of the piece of the progress. */
  readonly pace: number;

  /** Number of the piece of the way. */
  readonly piece: number;

  /** First second of the progress. */
  readonly from: number;

  /** Last second of the progress. */
  readonly to: number;
}

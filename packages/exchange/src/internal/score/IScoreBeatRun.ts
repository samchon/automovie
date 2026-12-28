/** A simple or compound meter written as one count, without an array per beat. */
export interface IScoreBeatRun {
  /** Counts per beat. */
  readonly unit: 1 | 3;

  /** Number of beats in a whole bar. */
  readonly length: number;
}

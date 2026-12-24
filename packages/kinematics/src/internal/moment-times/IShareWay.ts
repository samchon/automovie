/** What a chain of bounds asks between two moments, over moments that are still open. */
export interface IShareWay {
  /** Number of the moment from which it counts. */
  readonly from: number;

  /** Number of the moment to which it counts. */
  readonly to: number;

  /** Least seconds between them. */
  readonly least: number;

  /** Number of the first duration on the chain, -1 when it is the floor. */
  readonly duration: number;
}

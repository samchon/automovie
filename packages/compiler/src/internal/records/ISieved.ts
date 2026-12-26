/** The place of an entry in the queue of answers that may be dropped. */
export interface ISieved<Entry> {
  queued: boolean;

  /** Whether it was asked for since the hand last came by. */
  visited: boolean;
  newer?: Entry;
  older?: Entry;
}

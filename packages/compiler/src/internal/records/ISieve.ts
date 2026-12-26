/** The queue of answers that may be dropped, and where the hand stands in it. */
export interface ISieve<Entry> {
  newest?: Entry;
  oldest?: Entry;
  hand?: Entry;

  /** Number of its entries. */
  queued: number;
}

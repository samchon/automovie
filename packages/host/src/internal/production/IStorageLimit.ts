/** How much one store of a production may hold, and for how long. */
export interface IStorageLimit {
  /** Bytes of all its entries together, or null for no limit. */
  readonly maximumBytes: number | null;

  /** Days an entry is kept after its last use, or null for no limit. */
  readonly maximumDays: number | null;
}

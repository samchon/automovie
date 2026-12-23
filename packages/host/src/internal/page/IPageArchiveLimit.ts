/** How much the stored archives of a production may hold, and for how long. */
export interface IPageArchiveLimit {
  /** Bytes of all archives together, or null for no limit. */
  readonly maximumBytes: number | null;

  /** Days an archive is kept after its last use, or null for no limit. */
  readonly maximumDays: number | null;
}

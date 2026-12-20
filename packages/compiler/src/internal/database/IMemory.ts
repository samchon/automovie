/** Encoded data bytes and backing allocations, independent of process memory. */
export interface IMemory {
  readonly retained: number;
  /** Memo bytes before trimming, for the current or most recent request. */
  readonly peak: number;
  readonly inputs: number;
  /** Additional input roots held exclusively by one or more pins. */
  readonly pinned: number;
  /** Distinct snapshots, including pins on a live source. */
  readonly snapshots: number;
}

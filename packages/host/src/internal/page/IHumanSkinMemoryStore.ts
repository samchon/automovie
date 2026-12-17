/**
 * A capture host's in-memory prepared-skin archives, keyed `<version>/<hash>`.
 *
 * Explicit host-owned state, never a global cache: created by
 * `AutoMovieHostCaptureSession.open` when the caller requests reuse, shared by
 * every session the host serves, and released by `close`. Entries already lie
 * in memory, so reads and writes are synchronous. The store is read-through:
 * only archives the host already serves are retained.
 */
export interface IHumanSkinMemoryStore {
  /**
   * The retained archive bytes, or undefined when absent or evicted.
   *
   * A read counts as use, keeping the entry ahead of entries not read since.
   */
  read(key: string): Uint8Array | undefined;

  /**
   * Retain archive bytes, evicting the least recently used entries while the
   * byte budget would be exceeded. An archive larger than the budget is never
   * retained and removes any smaller prior entry for the same key.
   */
  write(key: string, bytes: Uint8Array): void;

  /** Start before opening the file so replacement can invalidate a pending read. */
  beginFill(key: string): (bytes: Uint8Array) => void;

  /** Remove one retained archive when its disk entry is replaced. */
  delete(key: string): void;

  /** Release every retained archive. */
  clear(): void;
}

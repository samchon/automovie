/**
 * A capture host's archives in memory, keyed by the file that stores each.
 *
 * Explicit host-owned state, never a global cache: created by
 * `AutoMovieHostCaptureSession.open` when the caller requests reuse, shared by
 * every session the host serves, and released by `close`. Entries already lie
 * in memory, so reads and writes are synchronous. The store is read-through:
 * only archives the host already serves are retained.
 */
export interface IPageArchiveMemory {
  /** The retained archive bytes, or undefined when they are not in memory. */
  read(key: string): Uint8Array | undefined;

  /**
   * Retain archive bytes in place of any prior ones for the same key. Bytes
   * that exceed what the other archives leave of the byte budget are not
   * retained, and no other archive gives way.
   */
  write(key: string, bytes: Uint8Array): void;

  /** Start before opening the file so replacement can invalidate a pending read. */
  beginFill(key: string): (bytes: Uint8Array) => void;

  /** Remove one retained archive when its disk entry is replaced. */
  delete(key: string): void;

  /** Release every retained archive. */
  clear(): void;
}

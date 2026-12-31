/**
 * A capture host's archives in memory, keyed by the file that stores each.
 *
 * Explicit host-owned state, never a global cache: created by
 * `AutoMovieHostCaptureSession.open` when the caller requests reuse, shared by
 * every session the host serves, and released by `close`. Only archives the
 * host already serves are retained.
 */
export interface IPageArchiveMemory {
  /**
   * The retained archive bytes, or undefined when they are not in memory or
   * belong to another generation. An undefined generation (a gone file) keeps
   * the retained bytes.
   */
  read(key: string, generation?: string): Uint8Array | undefined;

  /**
   * Retain archive bytes in place of any prior ones for the same key. Bytes
   * that exceed what the other archives leave of the byte budget are not
   * retained, and no other archive gives way.
   */
  write(key: string, bytes: Uint8Array, generation?: string): void;

  /** Whether the bytes already have room or a new fill could reserve it. */
  fits(key: string, size: number, generation?: string): boolean;

  /**
   * Share a read for the current generation, reserving its space before
   * opening. Undefined means the caller should stream the file instead.
   */
  fill(
    key: string,
    size: number,
    load: () => Promise<Uint8Array | undefined>,
    generation?: string,
  ): Promise<Uint8Array | undefined> | undefined;

  /** Remove one retained archive when its disk entry is replaced. */
  delete(key: string): void;

  /** Release every retained archive. */
  clear(): void;
}

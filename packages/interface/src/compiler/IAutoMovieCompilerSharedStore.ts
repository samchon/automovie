/**
 * Caller-owned bounded store that shares pure invariant query answers across
 * compiler sessions.
 *
 * Only answers that read no declaration (invariant queries whose result depends
 * solely on their input and the compiler version) may enter this store. The
 * caller owns its lifetime and byte budget, and releases all retained answers
 * with `close()`.
 */
export interface IAutoMovieCompilerSharedStore {
  /**
   * Byte capacity bound. Zero retains nothing. An answer that does not fit into
   * what is left is not stored, and those that are there stay.
   *
   * @minimum 0
   */
  readonly capacity: number;

  /**
   * Code version tag that partitions stored answers. A different version never
   * matches an earlier entry.
   */
  readonly version: string;

  /** Current bytes retained in the shared store. */
  readonly bytes: number;

  /** Number of invariant entries currently retained. */
  readonly size: number;

  /** Release all retained entries and reject further writes. */
  close(): void;
}
export namespace IAutoMovieCompilerSharedStore {
  /** Options for opening a bounded shared invariant store. */
  export interface IProps {
    /**
     * Maximum bytes retained across sessions.
     *
     * @default 268435456
     * @minimum 0
     */
    readonly capacity?: number;

    /**
     * Code or bundle version tag. Entries written under another version are
     * never returned.
     *
     * @default ""
     */
    readonly version?: string;
  }
}

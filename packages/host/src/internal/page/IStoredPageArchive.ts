/** One complete archive, or one result of the compiler, in a production's cache. */
export interface IStoredPageArchive {
  /** Absolute path of the archive. */
  readonly file: string;

  /** Name of the producer that made it, `compiler` for the compiler's own. */
  readonly producer: string;

  /**
   * Version of the preparation, such as `v130`. The compiler keeps the version of
   * a result inside it, so the host states none.
   */
  readonly version: string | null;

  /** Size in bytes. */
  readonly bytes: number;

  /** Last use, in milliseconds since 1970. */
  readonly usedAt: number;
}

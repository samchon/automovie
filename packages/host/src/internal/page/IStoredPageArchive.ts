/** One complete archive, or one result of the compiler, in a production's cache. */
export interface IStoredPageArchive {
  /** Absolute path of the archive. */
  readonly file: string;

  /** Name of the producer that made it, `compiler` for the compiler's own. */
  readonly producer: string;

  /** Size in bytes. */
  readonly bytes: number;

  /** Last use, in milliseconds since 1970. */
  readonly usedAt: number;

  /** The file generation observed when it was listed, when known. */
  readonly identity?: string;
}

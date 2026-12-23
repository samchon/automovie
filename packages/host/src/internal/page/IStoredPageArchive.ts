/** One complete archive in a production's store. */
export interface IStoredPageArchive {
  /** Absolute path of the archive. */
  readonly file: string;

  /** Name of the producer that made it. */
  readonly producer: string;

  /** Version of the preparation, such as `v130`. */
  readonly version: string;

  /** Size in bytes. */
  readonly bytes: number;

  /** Last use, in milliseconds since 1970. */
  readonly usedAt: number;
}

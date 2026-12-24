/** The frames one set of inputs keeps in its folder. */
export interface IStoredRenderCheckpoint {
  /** Absolute path of the folder. */
  readonly folder: string;

  /** Names of the files the host wrote in it, the manifest last. */
  readonly files: readonly string[];

  /** Size of those files in bytes. */
  readonly bytes: number;

  /** Last use, in milliseconds since 1970. */
  readonly usedAt: number;
}

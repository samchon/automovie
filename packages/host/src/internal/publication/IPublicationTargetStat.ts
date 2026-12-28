/** Comparable `lstat` identity of an existing publication target. */
export interface IPublicationTargetStat {
  /** Whether the target is a directory. */
  readonly isDirectory: boolean;

  /** Whether the target is a regular file. */
  readonly isFile: boolean;

  /** Filesystem device identifier. */
  readonly dev: bigint;

  /** Filesystem inode or file-index identifier. */
  readonly ino: bigint;

  /** File or directory byte size. */
  readonly size: bigint;

  /** Last modification timestamp in nanoseconds. */
  readonly mtimeNs: bigint;

  /** Last status-change timestamp in nanoseconds. */
  readonly ctimeNs: bigint;
}

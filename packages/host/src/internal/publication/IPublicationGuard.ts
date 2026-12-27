import type { IPublicationTargetSnapshot } from "./IPublicationTargetSnapshot";

/**
 * Recorded identity of a link-free publication parent directory and its target
 * paths captured before staging, re-verified immediately before committing
 * renames.
 */
export interface IPublicationGuard {
  /** Production root used to check directory ancestors, when known. */
  readonly root?: string;

  /** Parent directory holding the publication targets. */
  readonly parent: string;

  /** Real path of `parent` verified when staging began. */
  readonly parentRealpath: string;

  /** Device identity of `parent` verified when staging began. */
  readonly parentDev: bigint;

  /** Inode/file-index identity of `parent` verified when staging began. */
  readonly parentIno: bigint;

  /** Target paths snapshotted when staging began. */
  readonly targets: readonly IPublicationTargetSnapshot[];
}

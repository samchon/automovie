import type { InstalledFileHash } from "../file/InstalledFileHash";

/** What one command measures of the disk, which a branch and its original share. */
export interface IMotionTakeDigests {
  /** The digest of one file. */
  readonly file: InstalledFileHash;

  /** The digest of the runtime files of the package in a real folder. */
  readonly folder: (folder: string) => Promise<string>;
}

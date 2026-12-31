import type { IPageArchiveBuildFailure } from "./IPageArchiveBuildFailure";
import type { IPageArchiveBundle } from "./IPageArchiveBundle";

/** The program that makes the archives of one preparation entry. */
export interface IPageArchiveProgram {
  /**
   * What addresses the archives of this program: the digest of its bundle, or
   * the SDK's identity where the host can bundle none.
   */
  readonly identity: string;

  /** The bundle, or why there is none. */
  readonly bundle: IPageArchiveBundle | IPageArchiveBuildFailure;

  /** Whether the sources and options that the program was bundled from still stand. */
  verify?(): boolean;
}

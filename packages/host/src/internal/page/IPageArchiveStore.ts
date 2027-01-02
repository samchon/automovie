import type { IStoredPageArchive } from "./IStoredPageArchive";

/** What the host itself has stored in the archive folders of a production. */
export interface IPageArchiveStore {
  /** Complete archives, the one unused for longest first. */
  readonly archives: readonly IStoredPageArchive[];

  /** Files, or folders with their bytes, that a stopped preparation left behind. */
  readonly leftovers: readonly { readonly file: string; readonly bytes: number; readonly identity: string; readonly object?: string }[];
}

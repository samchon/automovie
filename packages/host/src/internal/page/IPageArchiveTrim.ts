import type { IStoredPageArchive } from "./IStoredPageArchive";

/** What a trim of the stored archives did. */
export interface IPageArchiveTrim {
  /** The archives that were dropped. */
  readonly dropped: readonly IStoredPageArchive[];

  /** The archives beyond the limit that stay because a server uses them. */
  readonly inUse: readonly IStoredPageArchive[];

  /** Bytes of the archives that stay. */
  readonly kept: number;

  /** Files of stopped preparations that were removed. */
  readonly leftovers: number;

  /** Bytes that the drop freed, leftovers included. */
  readonly freed: number;
}

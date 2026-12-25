import { type IPageArchiveBuildFailure } from "./IPageArchiveBuildFailure";
import { type IPageArchivePrepared } from "./IPageArchivePrepared";
import { type IPageArchiveRunFailure } from "./IPageArchiveRunFailure";

/** The terminal outcome of one Node-side preparation. */
export type IPageArchiveOutcome =
  | IPageArchivePrepared
  | IPageArchiveBuildFailure
  | IPageArchiveRunFailure;

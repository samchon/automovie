import type { IPublicationTargetStat } from "./IPublicationTargetStat";

/** Filesystem identity of one publication target captured when staging begins. */
export interface IPublicationTargetSnapshot {
  /** Absolute path of the publication target. */
  readonly path: string;

  /** Identity when the target existed at staging, or `null` when absent. */
  readonly stat: IPublicationTargetStat | null;
}

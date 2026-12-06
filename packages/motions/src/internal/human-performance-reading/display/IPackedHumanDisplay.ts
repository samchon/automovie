import type { IPackedHumanDisplayTrack } from "./IPackedHumanDisplayTrack";

/** Prepared packed display rows for a set of performers and their byte footprint. */
export interface IPackedHumanDisplay {
  /** Packed display tracks in caller demand order. */
  readonly tracks: readonly IPackedHumanDisplayTrack[];

  /** Total retained bytes across every track's typed array. */
  readonly bytes: number;
}

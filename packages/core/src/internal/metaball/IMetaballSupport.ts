import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

/** Snapshot of a compact spherical kernel and its metre bounds. */
export interface IMetaballSupport extends IAutoMovieMeshQueryHierarchy.IEntry {
  radius: number;
  strength: number;
  derivative: number;
}

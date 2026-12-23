import type { IRegionPoint } from "./IRegionPoint";

/** One straight boundary edge and the region that it bounds. */
export interface IRegionEdge {
  from: IRegionPoint;
  to: IRegionPoint;
  /** Ordinal of the region among all regions of both groups. */
  region: number;
}

import type { IHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/IHullSegmentWorkspace";

export interface IContactGjkWorkspace {
  readonly matrix: Float64Array;
  readonly gjk: IHullSegmentWorkspace;
  readonly aPoints: Float64Array;
  readonly bPoints: Float64Array;
}

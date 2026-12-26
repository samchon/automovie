import type { IAutoMovieMeshQueryHierarchyLeaf } from "@automovie/interface";

import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";

/**
 * Reusable single-leaf probe for querying point distances against prepared
 * gap surfaces without allocating a per-point box hierarchy.
 */
export interface IPointMeshGapProbe {
  /** Single-triangle leaf representing the active query point `(p, p, p)`. */
  readonly root: IAutoMovieMeshQueryHierarchyLeaf<IMeshGapTriangle>;

  /** Packed coordinates `[x, y, z, x, y, z, x, y, z]` backing the probe triangle. */
  readonly corners: Float64Array;

  /** Shared `[x, y, z]` bounds and centre of the single-point leaf and triangle. */
  readonly coords: [number, number, number];

  /** Running nearest-pair accumulator reset before each point query. */
  readonly best: IMeshGapBest;

  /** Three-element scratch buffer shared by `visitMeshGap` and witness lookup. */
  readonly scratch: Float64Array;
}

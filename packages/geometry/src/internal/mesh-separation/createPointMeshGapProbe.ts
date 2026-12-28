import type { IAutoMovieMeshQueryHierarchyLeaf } from "@automovie/interface";

import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import type { IPointMeshGapProbe } from "./IPointMeshGapProbe";

/**
 * Allocate a reusable single-leaf point probe for `locatePointMeshGap`.
 *
 * One probe can be shared across any number of points and prepared surfaces
 * within a single synchronous caller without allocating per-point hierarchies.
 */
export function createPointMeshGapProbe(): IPointMeshGapProbe {
  const corners: Float64Array = new Float64Array(9);
  const coords: [number, number, number] = [0, 0, 0];
  const triangle: IMeshGapTriangle = {
    ordinal: 0,
    corners,
    low: coords,
    high: coords,
    centre: coords,
  };
  const root: IAutoMovieMeshQueryHierarchyLeaf<IMeshGapTriangle> = {
    type: "leaf",
    low: coords,
    high: coords,
    triangles: [triangle],
  };
  const best: IMeshGapBest = {
    distance2: Infinity,
    witness: { kind: 0, i: 0, j: 0, k: 0, l: 0, s0: 0, s1: 0, s2: 0 },
  };
  const scratch: Float64Array = new Float64Array(3);
  return { root, corners, coords, best, scratch };
}

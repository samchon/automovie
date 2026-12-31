import { weldDistance } from "../mesh-topology/weldDistance";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { walkSurfaces } from "./walkSurfaces";

/**
 * Put the middle of all places that are as near as the nearest into `work.best`, which holds one of
 * them.
 *
 * @param distance That of the nearest, or of the deepest where convex parts cut each other.
 */
export function gatherNearestSurfaces(
  a: ISurfaceGapBody,
  b: ISurfaceGapBody,
  distance: number,
  work: ISurfaceGapWorkspace,
): void {
  const { best, sum, spots } = work;
  work.mode = "gather";
  work.limit = distance + weldDistance(a.reach + b.reach + distance);
  work.dimension = 0;
  work.several = false;
  spots.length = 0;
  sum.fill(0);
  walkSurfaces(a, b, work, 0, 0);
  // One isolated contact already has independently rounded witnesses.
  // Reconstructing B from A can discard its entire radial offset.
  if (work.dimension === 0 && spots.length === 3) {
    best.only = best.only && !work.several;
    return;
  }
  const { normal, pointA, pointB } = best;
  pointA.x = sum[0]! / sum[3]!;
  pointA.y = sum[1]! / sum[3]!;
  pointA.z = sum[2]! / sum[3]!;
  pointB.x = pointA.x + distance * normal.x;
  pointB.y = pointA.y + distance * normal.y;
  pointB.z = pointA.z + distance * normal.z;
  best.only = work.dimension === 0 && spots.length === 3 && !work.several;
}

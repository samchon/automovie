import { SAME_DIRECTION } from "../shape-separation/SAME_DIRECTION";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";

/**
 * Add a pair of parts that is as near as the nearest to the middle of all of them.
 *
 * Where parts meet over an area each counts by its square metres, and lengths and single
 * places beside it count for nothing. Without an area each length counts by its metres, and without one
 * each single place counts once, however many triangles meet there. So the middle does not depend on how
 * a surface is cut into triangles. A place with another normal than the nearest is not gathered. It
 * only tells that there are several.
 */
export function gatherSurfaceSpot(work: ISurfaceGapWorkspace): void {
  const { trial, best, sum, spots, separation: { shared } } = work;
  const { normal, pointA } = trial;
  if (
    normal.x * best.normal.x + normal.y * best.normal.y + normal.z * best.normal.z <
    SAME_DIRECTION
  ) {
    work.several = true;
    return;
  }
  const dimension: number = shared[0]!;
  if (dimension < work.dimension) return;
  if (dimension > work.dimension) {
    work.dimension = dimension;
    sum.fill(0);
  }
  if (dimension === 0) {
    const near: number = SAME *
      Math.max(Math.abs(pointA.x), Math.abs(pointA.y), Math.abs(pointA.z));
    for (let at: number = 0; at < spots.length; at += 3)
      if (
        Math.abs(spots[at]! - pointA.x) <= near &&
        Math.abs(spots[at + 1]! - pointA.y) <= near &&
        Math.abs(spots[at + 2]! - pointA.z) <= near
      )
        return;
    spots.push(pointA.x, pointA.y, pointA.z);
  }
  const weight: number = dimension === 0 ? 1 : shared[1]!;
  sum[0]! += weight * pointA.x;
  sum[1]! += weight * pointA.y;
  sum[2]! += weight * pointA.z;
  sum[3]! += weight;
}

/** Share of the greatest coordinate within which two places are one: rounding with three digits to spare. */
const SAME: number = 1e-12;

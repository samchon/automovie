import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { intervalGap } from "./intervalGap";

/**
 * A lower bound on the signed distance from a segment to a shape inside an
 * axis-aligned box, metres: the distance between the box and the segment's own
 * box (FCL's `AABB<S>::distance`, fcl ae86ecd,
 * include/fcl/math/bv/AABB-inl.h), less the `weldDistance` of the coordinates that it comes from. The segment lies
 * in its box and the shape in its bounds, so where the boxes are apart the
 * segment lies outside the shape, its signed distance is its distance, and no
 * point of it lies nearer the shape than the boxes' distance; the slack keeps
 * the bound below a computed distance whatever the rounding of either. Where
 * the boxes meet, the segment may enter the shape, whose signed distance is
 * then negative to any depth, so the bound is negative infinity.
 *
 * A distance query that keeps the least distance found so far reads only the
 * candidates whose bound lies below it, as FCL's distance broad phase does
 * (`DynamicAABBTreeCollisionManager::distanceRecurse_`,
 * include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h:309-342).
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the distance
 * between two boxes
 */
export function segmentBoxBound(
  box: IAutoMoviePhysicalShapeBounds.IResult,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const x: number = intervalGap(
    Math.min(a.x, b.x),
    Math.max(a.x, b.x),
    box.min.x,
    box.max.x,
  );
  const y: number = intervalGap(
    Math.min(a.y, b.y),
    Math.max(a.y, b.y),
    box.min.y,
    box.max.y,
  );
  const z: number = intervalGap(
    Math.min(a.z, b.z),
    Math.max(a.z, b.z),
    box.min.z,
    box.max.z,
  );
  const squared: number = x * x + y * y + z * z;
  // A subnormal square can round upward by more than the weld allowance.
  if (!(squared >= MINIMUM_NORMAL_BINARY64) || squared === Infinity) return -Infinity;
  const apart: number = Math.sqrt(squared);
  // The near side of the box lies no farther out than the segment and the way to it.
  const reach: number = apart + Math.max(
    Math.abs(a.x), Math.abs(a.y), Math.abs(a.z), Math.abs(b.x), Math.abs(b.y), Math.abs(b.z),
  );
  return apart - weldDistance(reach);
}

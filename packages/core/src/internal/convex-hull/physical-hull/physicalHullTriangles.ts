import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullMesh } from "./buildPhysicalHullMesh";

/**
 * Triangulate a point set's convex hull by quickhull.
 *
 * Triangles wind counter-clockwise seen from outside. The hull starts from a
 * tetrahedron of extreme points and adds each triangle's farthest outside
 * point, replacing the visible region by a fan to its horizon. Points within
 * `tolerance` of every plane never join, so coplanar points can form several
 * triangles of one plane. Returns no triangles when the points span no volume.
 * Throws when a horizon is not one closed loop.
 */
export function physicalHullTriangles(
  points: readonly IAutoMovieVector3[],
  tolerance: number,
): number[] {
  return buildPhysicalHullMesh(points, tolerance).triangles;
}

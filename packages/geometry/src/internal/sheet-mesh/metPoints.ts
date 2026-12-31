import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareMetPoints } from "./prepareMetPoints";

/**
 * List the vertex indices of every triangle in a flat `XZ` mesh that intersects a convex
 * planar shape, or an empty set when the shape lies outside the mesh.
 *
 * Uses the separating-axis test over the edge normals of each triangle and of `shape`.
 *
 * @param points Planar vertices (`x`, `z`).
 * @param triangles Three vertex indices per triangle.
 * @param shape Corners of the convex shape around once (1 point, 2 for a segment, 3+ polygon).
 * @param rounding Distance that the rounding of the coordinates can put between a triangle and a
 *   shape that touch. Without it the coordinates are taken as exact.
 */
export function metPoints(
  points: readonly IAutoMovieVector3[],
  triangles: Uint32Array,
  shape: readonly IAutoMovieVector3[],
  rounding: number = 0,
): ReadonlySet<number> {
  return prepareMetPoints(points, triangles, false)(shape, rounding);
}

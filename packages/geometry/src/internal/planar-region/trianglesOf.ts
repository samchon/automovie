import type {
  IAutoMovieRegionRing,
  IAutoMovieVector2,
} from "@automovie/interface";

import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";

/**
 * Cut a canonical region into constrained Delaunay triangles of its own points.
 *
 * The caller supplies the layout of `canonicalRegion`, whose rings neither cross themselves nor
 * each other, so there always are triangles. Every point of a side stays a corner. Where rings
 * touch, the triangles name the first of the points at that place.
 *
 * @returns Counterclockwise corners, three for each triangle, as indices into the points.
 */
export function trianglesOf(
  points: readonly IAutoMovieVector2[],
  rings: readonly IAutoMovieRegionRing[],
): number[] {
  return triangulatePlanarGraph(
    points.map(({ x, y }) => [x, y]),
    rings.flatMap(({ start, count }) =>
      Array.from({ length: count }, (_, side) => [start + side, start + ((side + 1) % count)] as const),
    ),
  ).triangles.flat();
}

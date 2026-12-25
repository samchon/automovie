import {
  AutoMovieGeometryPlanarAreaOperations,
  AutoMovieGeometryPlanarIntersectionOperations,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** The area that two groups of triangles have in common. The triangles of one group do not overlap. */
export function commonArea(
  a: readonly (readonly AutoMovieVector2Tuple[])[],
  b: readonly (readonly AutoMovieVector2Tuple[])[],
): number {
  let area: number = 0;
  for (const one of a)
    for (const other of b) {
      const common = AutoMovieGeometryPlanarIntersectionOperations.intersectConvexPolygons(
        one,
        other,
      );
      if (!common.success) return Number.NaN;
      if (common.value.length > 2)
        area +=
          Math.abs(AutoMovieGeometryPlanarAreaOperations.measureTuplePlanarArea(common.value));
    }
  return area;
}

import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** The area that two groups of triangles have in common. The triangles of one group do not overlap. */
export function commonArea(
  a: readonly (readonly AutoMovieVector2Tuple[])[],
  b: readonly (readonly AutoMovieVector2Tuple[])[],
  contribute?: (triangle: number, gradient: readonly number[]) => void,
): number {
  let area: number = 0;
  const gradient: number[] | undefined = contribute && [];
  for (const [triangle, one] of a.entries())
    for (const other of b) {
      area += AutoMovieGeometryPhysics.projectedTriangleCover(one, other, gradient);
      if (gradient) contribute!(triangle, gradient);
    }
  return area;
}

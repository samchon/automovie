import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** Cut an outline into triangles of three corners each, or give `null` for one that crosses itself. */
export function cutOutline(
  outline: readonly AutoMovieVector2Tuple[],
): readonly (readonly AutoMovieVector2Tuple[])[] | null {
  const cut = AutoMovieGeometryPlanarAreaOperations.triangulateRegion(
    outline.map(([x, y]) => ({ x, y })),
    [],
    "surface",
  );
  if (!cut.success) return null;
  const { points, triangles } = cut.value;
  return Array.from({ length: triangles.length / 3 }, (_, index) =>
    [0, 1, 2].map((corner): AutoMovieVector2Tuple => {
      const { x, y } = points[triangles[3 * index + corner]!]!;
      return [x, y];
    }),
  );
}

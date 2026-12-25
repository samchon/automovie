import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Cut an outline into triangles of three corners each, none where it bounds no area.
 *
 * Where it crosses itself, its area is what it goes around an odd number of times.
 */
export function cutOutline(
  outline: readonly (readonly [x: number, y: number])[],
): readonly (readonly [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple])[] {
  const { value: parts } = AutoMovieGeometryPlanarAreaOperations.triangulatePlanarParts(
    outline.map(([x, y]) => ({ x, y })),
    [],
    "surface",
  );
  return parts.flatMap(({ points, triangles }) => {
    const cornerOf = (at: number): AutoMovieVector2Tuple => {
      const { x, y } = points[triangles[at]!]!;
      return [x, y];
    };
    return Array.from(
      { length: triangles.length / 3 },
      (_, index) => [cornerOf(3 * index), cornerOf(3 * index + 1), cornerOf(3 * index + 2)] as const,
    );
  });
}

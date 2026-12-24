import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
} from "@automovie/interface";

/** Part the area of an outline into triangles. */
export function partOutline(
  outline: readonly Point[],
): readonly (readonly [Point, Point, Point])[] {
  const area: IAutoMovieResult<IAutoMovieRegionTriangulation, IAutoMovieGeometryError, null> = AutoMovieGeometryPlanarAreaOperations.triangulateRegion(
    outline.map(([x, y]) => ({ x, y })),
    [],
    "outline",
  );
  // The admission of a rig refuses an outline without an area and one that meets itself.
  if (!area.success)
    throw new Error("The outline of an admitted surface has no triangles.");
  const { points, triangles } = area.value;
  return Array.from(
    { length: triangles.length / 3 },
    (_, index) => [cornerOf(3 * index), cornerOf(3 * index + 1), cornerOf(3 * index + 2)] as const,
  );

  function cornerOf(at: number): Point {
    const { x, y } = points[triangles[at]!]!;
    return [x, y];
  }
}

type Point = readonly [number, number];

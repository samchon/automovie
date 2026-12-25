import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";

/**
 * Part the area of an outline into triangles.
 *
 * The admission of a rig tells an outline that crosses itself, whose parts are taken, and one
 * without an area, which is the flat fan of its corners.
 */
export function partOutline(
  outline: readonly Point[],
): readonly (readonly [Point, Point, Point])[] {
  const parts = AutoMovieGeometryPlanarAreaOperations.triangulatePlanarParts(
    outline.map(([x, y]) => ({ x, y })),
    [],
    "outline",
  ).value;
  if (!parts.length)
    return outline.slice(2).map((corner, index) => [outline[0]!, outline[index + 1]!, corner] as const);
  return parts.flatMap(({ points, triangles }) => {
    const cornerOf = (at: number): Point => {
      const { x, y } = points[triangles[at]!]!;
      return [x, y];
    };
    return Array.from(
      { length: triangles.length / 3 },
      (_, index) => [cornerOf(3 * index), cornerOf(3 * index + 1), cornerOf(3 * index + 2)] as const,
    );
  });
}

type Point = readonly [number, number];

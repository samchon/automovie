import type { IHumanFaceUnits } from "./IHumanFaceUnits";

/**
 * Cut the region's polygons into triangles, each polygon as a fan about one of
 * its corners.
 *
 * The fans about corners 0 and 1 cut a quad along its two diagonals.
 *
 * @param units The region's polygons.
 * @param corner The corner each fan starts from, counted from the polygon's
 *   first.
 * @returns Vertex indices, three per triangle, wound as the polygons.
 */
export function fanHumanFacePolygons(
  { polygons, polygonStarts }: Pick<IHumanFaceUnits, "polygons" | "polygonStarts">,
  corner: number = 0,
): number[] {
  const triangles: number[] = [];
  for (let f: number = 0; f + 1 < polygonStarts.length; ++f) {
    const start: number = polygonStarts[f]!;
    const sides: number = polygonStarts[f + 1]! - start;
    const at = (k: number): number => polygons[start + ((corner + k) % sides)]!;
    for (let k: number = 2; k < sides; ++k)
      triangles.push(at(0), at(k - 1), at(k));
  }
  return triangles;
}

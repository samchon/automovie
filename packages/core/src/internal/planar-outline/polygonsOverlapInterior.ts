import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { polygonInteriorTriangles } from "./polygonInteriorTriangles";
import { polygonTrianglesOverlapInterior } from "./polygonTrianglesOverlapInterior";

/**
 * Whether two simple rings share area, rather than only meeting on their
 * boundaries. Each ring is ear-clipped once and the convex triangle pairs are
 * clipped by the existing planar intersection machinery.
 */
export function polygonsOverlapInterior(
  left: readonly IAutoMoviePlanarPoint[],
  right: readonly IAutoMoviePlanarPoint[],
): boolean {
  const subject: [number, number][][] | null = polygonInteriorTriangles(left);
  const boundary: [number, number][][] | null = polygonInteriorTriangles(right);
  return (
    subject !== null &&
    boundary !== null &&
    polygonTrianglesOverlapInterior(subject, boundary)
  );
}

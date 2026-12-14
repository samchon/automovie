import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalHullTriangle } from "./IPhysicalHullTriangle";

/**
 * Measure a point's signed distance in front of a triangle's plane.
 *
 * @param face The triangle.
 * @param p The point.
 * @returns Positive in front of the triangle, negative behind it.
 */
export function readPhysicalHullTriangleDistance(
  face: IPhysicalHullTriangle,
  p: IAutoMovieVector3,
): number {
  return (
    face.normal[0] * p.x +
    face.normal[1] * p.y +
    face.normal[2] * p.z -
    face.offset
  );
}

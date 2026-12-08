import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { subtract } from "../../vectors/vector3/subtract";

/**
 * A tetrahedron's signed volume times six: positive when its fourth point
 * lies on the side the first three's right-hand normal faces.
 * Parameter points: The points.
 * Parameter t: The tetrahedron.
 * Returns: Cubic metres times six.
 */
export function delaunayVolumeImplementation(
  points: readonly IAutoMovieVector3[],
  t: readonly [number, number, number, number],
): number {
  const a: IAutoMovieVector3 = points[t[0]]!;
  return dot(
    cross(subtract(points[t[1]]!, a), subtract(points[t[2]]!, a)),
    subtract(points[t[3]]!, a),
  );
}

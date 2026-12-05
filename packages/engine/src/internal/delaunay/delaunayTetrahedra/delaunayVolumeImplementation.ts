import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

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
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.cross(
      AutoMovieEngineVector3.subtract(points[t[1]]!, a),
      AutoMovieEngineVector3.subtract(points[t[2]]!, a),
    ),
    AutoMovieEngineVector3.subtract(points[t[3]]!, a),
  );
}

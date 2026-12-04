import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Two unit directions across a normal.
 * Parameter n: The unit normal.
 * Returns: Two unit directions perpendicular to it and to each other.
 */
export function tangents(
  n: IAutoMovieVector3,
): [IAutoMovieVector3, IAutoMovieVector3] {
  const helper: IAutoMovieVector3 =
    Math.abs(n.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const t1: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(n, helper),
  );
  return [t1, AutoMovieEngineVector3.cross(n, t1)];
}

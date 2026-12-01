import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A right-handed orthonormal basis whose first vector lies along a direction.
 * Parameter direction: The direction, any length; a zero direction takes +Z.
 * Returns: Three unit vectors: along the direction, across it and across
 * both.
 */
export function humanVariationDrawBasis(direction: IAutoMovieVector3): IAutoMovieVector3[] {
  const along: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(direction) > 1e-9
      ? AutoMovieEngineVector3.normalize(direction)
      : { x: 0, y: 0, z: 1 };
  const reference: IAutoMovieVector3 =
    Math.abs(along.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const first: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(reference, along),
  );
  return [along, first, AutoMovieEngineVector3.cross(along, first)];
}

import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The signed lower bound of a body's distance before querying its colliders.
 */
export function distanceFromRoot(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  root: IAutoMovieVector3,
  reach: number,
): number {
  return AutoMovieEngineMath.preparePointSegmentDistance(a, b)(root) - reach;
}

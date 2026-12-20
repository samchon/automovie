import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A bind bone direction of the prior as a unit vector.
 *
 * @param v The direction's three numbers.
 * @returns The unit direction.
 */
export function humanArmLawDirection(
  v: readonly number[],
): AutoMovieVector3Tuple {
  return AutoMovieGeometryVector3.normalizeTuple([v[0]!, v[1]!, v[2]!]);
}

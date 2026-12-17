import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A left landmark reflected onto the right side (rule J6).
 *
 * @param p A point `[x, y, z]`, mm.
 * @returns The point with z negated.
 */
export function humanTrunkLandmarksMirror(
  p: Readonly< AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  return [p[0], p[1], -p[2]];
}

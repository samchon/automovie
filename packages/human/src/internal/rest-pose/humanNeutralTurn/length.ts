import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

export function length(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return Math.hypot(...AutoMovieHumanSkeletonMath.sub(a, b));
}

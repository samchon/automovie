import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

import { dot } from "./dot";

export function perpendicular(
  v: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieHumanSkeletonMath.sub(
    v,
    AutoMovieHumanSkeletonMath.times(n, dot(v, n)),
  );
}

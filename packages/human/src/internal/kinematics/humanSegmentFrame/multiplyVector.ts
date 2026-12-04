import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import { dot } from "./dot";

export function multiplyVector(
  m: AutoMovieMatrix3Tuple,
  v: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
}

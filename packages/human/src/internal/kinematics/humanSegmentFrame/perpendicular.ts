import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sub } from "./sub";
import { scale } from "./scale";
import { dot } from "./dot";
import { unit } from "./unit";

export function perpendicular(
  a: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return unit(sub(a, scale(n, dot(a, n))));
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sub } from "./sub";
import { scale } from "./scale";
import { dot } from "./dot";
import { unit } from "./unit";

/*
 * The part of u square to a unit normal, as a unit vector.
 */
export function orthogonal(
  u: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return unit(sub(u, scale(n, dot(u, n))));
}

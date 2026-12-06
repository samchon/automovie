import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { add } from "./add";
import { sub } from "./sub";
import { scale } from "./scale";

/** Interpolate `a + (b - a) t` without clamping. */
export function mix(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  t: number,
): AutoMovieVector3Tuple {
  return add(a, scale(sub(b, a), t));
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { scale } from "./scale";

export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return scale(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { scale } from "./scale";

export function normalize(
  a: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple {
  const length: number = Math.hypot(a[0], a[1], a[2]);
  return length > 0 ? scale(a, 1 / length) : [0, 0, 0];
}

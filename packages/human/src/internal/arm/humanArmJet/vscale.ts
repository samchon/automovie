import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { scale } from "./scale";

export function vscale(
  a: AutoMovieVector3Jet2,
  k: number,
): AutoMovieVector3Jet2 {
  return [scale(a[0], k), scale(a[1], k), scale(a[2], k)];
}

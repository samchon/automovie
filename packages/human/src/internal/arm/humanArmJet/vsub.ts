import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { sub } from "./sub";

export function vsub(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [sub(a[0], b[0]), sub(a[1], b[1]), sub(a[2], b[2])];
}

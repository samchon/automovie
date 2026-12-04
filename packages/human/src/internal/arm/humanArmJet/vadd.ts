import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { add } from "./add";

export function vadd(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [add(a[0], b[0]), add(a[1], b[1]), add(a[2], b[2])];
}

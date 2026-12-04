import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { sub } from "./sub";
import { mul } from "./mul";

export function cross(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [
    sub(mul(a[1], b[2]), mul(a[2], b[1])),
    sub(mul(a[2], b[0]), mul(a[0], b[2])),
    sub(mul(a[0], b[1]), mul(a[1], b[0])),
  ];
}

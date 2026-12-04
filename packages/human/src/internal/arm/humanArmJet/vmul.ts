import type { AutoMovieScalarJet2, AutoMovieVector3Jet2 } from "@automovie/interface";

import { mul } from "./mul";

export function vmul(
  a: AutoMovieVector3Jet2,
  s: AutoMovieScalarJet2,
): AutoMovieVector3Jet2 {
  return [mul(a[0], s), mul(a[1], s), mul(a[2], s)];
}

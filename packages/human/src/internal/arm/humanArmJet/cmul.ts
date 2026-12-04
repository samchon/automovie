import type { AutoMovieScalarJet2, AutoMovieVector3Jet2, AutoMovieVector3Tuple } from "@automovie/interface";

import { scale } from "./scale";

export function cmul(
  a: Readonly<AutoMovieVector3Tuple>,
  s: AutoMovieScalarJet2,
): AutoMovieVector3Jet2 {
  return [scale(s, a[0]), scale(s, a[1]), scale(s, a[2])];
}

import type { AutoMovieScalarJet2, AutoMovieVector3Jet2 } from "@automovie/interface";

import { add } from "./add";
import { mul } from "./mul";

export function dot(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieScalarJet2 {
  return add(add(mul(a[0], b[0]), mul(a[1], b[1])), mul(a[2], b[2]));
}

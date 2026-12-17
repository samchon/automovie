import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanJetAdd } from "./humanJetAdd";

/** Vector sum. */
export function humanJetVadd(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [
    humanJetAdd(a[0], b[0]),
    humanJetAdd(a[1], b[1]),
    humanJetAdd(a[2], b[2]),
  ];
}

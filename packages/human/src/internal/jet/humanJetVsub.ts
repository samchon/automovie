import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanJetSub } from "./humanJetSub";

/** Vector difference. */
export function humanJetVsub(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [
    humanJetSub(a[0], b[0]),
    humanJetSub(a[1], b[1]),
    humanJetSub(a[2], b[2]),
  ];
}

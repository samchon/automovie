import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanArmJetSub } from "./humanArmJetSub";

/** Vector difference. */
export function humanArmJetVsub(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [
    humanArmJetSub(a[0], b[0]),
    humanArmJetSub(a[1], b[1]),
    humanArmJetSub(a[2], b[2]),
  ];
}

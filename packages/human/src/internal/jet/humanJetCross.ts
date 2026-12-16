import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanJetMul } from "./humanJetMul";
import { humanJetSub } from "./humanJetSub";

/** Cross product. */
export function humanJetCross(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [
    humanJetSub(humanJetMul(a[1], b[2]), humanJetMul(a[2], b[1])),
    humanJetSub(humanJetMul(a[2], b[0]), humanJetMul(a[0], b[2])),
    humanJetSub(humanJetMul(a[0], b[1]), humanJetMul(a[1], b[0])),
  ];
}

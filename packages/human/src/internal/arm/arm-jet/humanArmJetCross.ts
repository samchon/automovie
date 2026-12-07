import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanArmJetMul } from "./humanArmJetMul";
import { humanArmJetSub } from "./humanArmJetSub";

/** Cross product. */
export function humanArmJetCross(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [
    humanArmJetSub(humanArmJetMul(a[1], b[2]), humanArmJetMul(a[2], b[1])),
    humanArmJetSub(humanArmJetMul(a[2], b[0]), humanArmJetMul(a[0], b[2])),
    humanArmJetSub(humanArmJetMul(a[0], b[1]), humanArmJetMul(a[1], b[0])),
  ];
}

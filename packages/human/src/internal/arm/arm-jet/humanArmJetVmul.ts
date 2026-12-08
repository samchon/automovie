import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
} from "@automovie/interface";

import { humanArmJetMul } from "./humanArmJetMul";

/** A vector jet times a scalar jet. */
export function humanArmJetVmul(
  a: AutoMovieVector3Jet2,
  s: AutoMovieScalarJet2,
): AutoMovieVector3Jet2 {
  return [
    humanArmJetMul(a[0], s),
    humanArmJetMul(a[1], s),
    humanArmJetMul(a[2], s),
  ];
}

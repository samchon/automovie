import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
} from "@automovie/interface";

import { humanArmJetAdd } from "./humanArmJetAdd";
import { humanArmJetMul } from "./humanArmJetMul";

/** Dot product. */
export function humanArmJetDot(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieScalarJet2 {
  return humanArmJetAdd(
    humanArmJetAdd(humanArmJetMul(a[0], b[0]), humanArmJetMul(a[1], b[1])),
    humanArmJetMul(a[2], b[2]),
  );
}

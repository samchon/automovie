import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
} from "@automovie/interface";

import { humanJetAdd } from "./humanJetAdd";
import { humanJetMul } from "./humanJetMul";

/** Dot product. */
export function humanJetDot(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieScalarJet2 {
  return humanJetAdd(
    humanJetAdd(humanJetMul(a[0], b[0]), humanJetMul(a[1], b[1])),
    humanJetMul(a[2], b[2]),
  );
}

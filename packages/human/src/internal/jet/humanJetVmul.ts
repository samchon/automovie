import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
} from "@automovie/interface";

import { humanJetMul } from "./humanJetMul";

/** A vector jet times a scalar jet. */
export function humanJetVmul(
  a: AutoMovieVector3Jet2,
  s: AutoMovieScalarJet2,
): AutoMovieVector3Jet2 {
  return [
    humanJetMul(a[0], s),
    humanJetMul(a[1], s),
    humanJetMul(a[2], s),
  ];
}

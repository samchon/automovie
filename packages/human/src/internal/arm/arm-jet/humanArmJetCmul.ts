import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanArmJetScale } from "./humanArmJetScale";

/** A constant vector times a scalar jet. */
export function humanArmJetCmul(
  a: Readonly<AutoMovieVector3Tuple>,
  s: AutoMovieScalarJet2,
): AutoMovieVector3Jet2 {
  return [
    humanArmJetScale(s, a[0]),
    humanArmJetScale(s, a[1]),
    humanArmJetScale(s, a[2]),
  ];
}

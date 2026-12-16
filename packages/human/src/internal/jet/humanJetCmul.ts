import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanJetScale } from "./humanJetScale";

/** A constant vector times a scalar jet. */
export function humanJetCmul(
  a: Readonly<AutoMovieVector3Tuple>,
  s: AutoMovieScalarJet2,
): AutoMovieVector3Jet2 {
  return [
    humanJetScale(s, a[0]),
    humanJetScale(s, a[1]),
    humanJetScale(s, a[2]),
  ];
}

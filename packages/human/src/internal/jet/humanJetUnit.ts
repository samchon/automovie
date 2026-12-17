import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanJetC } from "./humanJetC";
import { humanJetDiv } from "./humanJetDiv";
import { humanJetDot } from "./humanJetDot";
import { humanJetSqrt } from "./humanJetSqrt";
import { humanJetVmul } from "./humanJetVmul";

/** The unit vector. */
export function humanJetUnit(a: AutoMovieVector3Jet2): AutoMovieVector3Jet2 {
  return humanJetVmul(
    a,
    humanJetDiv(humanJetC(1), humanJetSqrt(humanJetDot(a, a))),
  );
}

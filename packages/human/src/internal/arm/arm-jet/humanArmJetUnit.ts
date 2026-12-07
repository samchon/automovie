import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanArmJetC } from "./humanArmJetC";
import { humanArmJetDiv } from "./humanArmJetDiv";
import { humanArmJetDot } from "./humanArmJetDot";
import { humanArmJetSqrt } from "./humanArmJetSqrt";
import { humanArmJetVmul } from "./humanArmJetVmul";

/** The unit vector. */
export function humanArmJetUnit(a: AutoMovieVector3Jet2): AutoMovieVector3Jet2 {
  return humanArmJetVmul(
    a,
    humanArmJetDiv(humanArmJetC(1), humanArmJetSqrt(humanArmJetDot(a, a))),
  );
}

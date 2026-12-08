import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanArmJetApply } from "./humanArmJetApply";
import { humanArmJetMul } from "./humanArmJetMul";

/** Quotient. */
export function humanArmJetDiv(
  a: AutoMovieScalarJet2,
  b: AutoMovieScalarJet2,
): AutoMovieScalarJet2 {
  return humanArmJetMul(
    a,
    humanArmJetApply(b, 1 / b[0], -1 / (b[0] * b[0]), 2 / (b[0] * b[0] * b[0])),
  );
}

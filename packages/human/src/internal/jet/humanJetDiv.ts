import type { AutoMovieScalarJet2 } from "@automovie/interface";

import { humanJetApply } from "./humanJetApply";
import { humanJetMul } from "./humanJetMul";

/** Quotient. */
export function humanJetDiv(
  a: AutoMovieScalarJet2,
  b: AutoMovieScalarJet2,
): AutoMovieScalarJet2 {
  return humanJetMul(
    a,
    humanJetApply(b, 1 / b[0], -1 / (b[0] * b[0]), 2 / (b[0] * b[0] * b[0])),
  );
}

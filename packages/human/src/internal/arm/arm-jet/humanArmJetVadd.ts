import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanArmJetAdd } from "./humanArmJetAdd";

/** Vector sum. */
export function humanArmJetVadd(
  a: AutoMovieVector3Jet2,
  b: AutoMovieVector3Jet2,
): AutoMovieVector3Jet2 {
  return [
    humanArmJetAdd(a[0], b[0]),
    humanArmJetAdd(a[1], b[1]),
    humanArmJetAdd(a[2], b[2]),
  ];
}

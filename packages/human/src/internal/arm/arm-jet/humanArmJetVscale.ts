import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanArmJetScale } from "./humanArmJetScale";

/** A vector jet times a constant. */
export function humanArmJetVscale(
  a: AutoMovieVector3Jet2,
  k: number,
): AutoMovieVector3Jet2 {
  return [
    humanArmJetScale(a[0], k),
    humanArmJetScale(a[1], k),
    humanArmJetScale(a[2], k),
  ];
}

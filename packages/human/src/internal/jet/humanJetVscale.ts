import type { AutoMovieVector3Jet2 } from "@automovie/interface";

import { humanJetScale } from "./humanJetScale";

/** A vector jet times a constant. */
export function humanJetVscale(
  a: AutoMovieVector3Jet2,
  k: number,
): AutoMovieVector3Jet2 {
  return [
    humanJetScale(a[0], k),
    humanJetScale(a[1], k),
    humanJetScale(a[2], k),
  ];
}

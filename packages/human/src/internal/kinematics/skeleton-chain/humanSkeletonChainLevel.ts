import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSkeletonChainMean } from "./humanSkeletonChainMean";

/** Mean height of a ring. */
export function humanSkeletonChainLevel(ring: AutoMovieVector3Tuple[]): number {
  return humanSkeletonChainMean(ring, 1);
}

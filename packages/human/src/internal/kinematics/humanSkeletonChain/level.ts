import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { mean } from "./mean";

export function level(ring: AutoMovieVector3Tuple[]): number {
  return mean(ring, 1);
}

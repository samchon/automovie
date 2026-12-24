import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";

import { readHumanNormalQuantile } from "./readHumanNormalQuantile";

/** Draw a standard normal cut at two deviations, by inverting its distribution inside the cut. */
export function drawWithinTwo(seed: string): number {
  return readHumanNormalQuantile(
    TAIL + Random.createRandom(seed).float(0) * (1 - 2 * TAIL),
  );
}

/** The share of the standard normal below minus two deviations. */
const TAIL: number = 0.022750131948179195;

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

/** Measure a point's distance from its chord's midpoint, in world mm. */
export function createConstructionProfileGridDeviation(
  point: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return hypotBinary64(
    point[0] - (a[0] / 2 + b[0] / 2),
    point[1] - (a[1] / 2 + b[1] / 2),
    point[2] - (a[2] / 2 + b[2] / 2),
  );
}

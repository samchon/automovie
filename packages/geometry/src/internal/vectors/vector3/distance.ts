import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/**
 * Measure the Euclidean distance between two points.
 *
 * Extreme differences take a scaled norm. A difference or distance beyond the
 * binary64 range yields `Infinity`.
 */
export function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z);
}

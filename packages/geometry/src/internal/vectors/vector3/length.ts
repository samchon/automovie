import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/**
 * Measure a vector's Euclidean length.
 *
 * Extreme components take a scaled norm, so only a length beyond the binary64
 * range is `Infinity`.
 */
export function length(a: IAutoMovieVector3): number {
  return hypotBinary64(a.x, a.y, a.z);
}

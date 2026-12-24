import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Measure the three-dimensional distance between world points in metres. */
export function spatialDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return hypotBinary64(b.x - a.x, b.y - a.y, b.z - a.z);
}

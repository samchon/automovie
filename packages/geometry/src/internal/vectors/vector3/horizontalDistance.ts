import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/** Measure the distance between two points in the XZ plane. */
export function horizontalDistance(
  a: Pick<IAutoMovieVector3, "x" | "z">,
  b: Pick<IAutoMovieVector3, "x" | "z">,
): number {
  return hypotBinary64(a.x - b.x, a.z - b.z);
}

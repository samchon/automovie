import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

export function norm(a: Readonly<AutoMovieVector3Tuple>): number {
  return hypotBinary64(a[0], a[1], a[2]);
}

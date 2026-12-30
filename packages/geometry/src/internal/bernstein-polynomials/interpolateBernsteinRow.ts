import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { mixCoordinate } from "../curve/engineCurveMath64/mixCoordinate";

/** Advance one de Casteljau level in the active prefix of an owned row. */
export function interpolateBernsteinRow(
  row: AutoMovieVector3Tuple[],
  length: number,
  t: number,
): void {
  for (let i: number = 0; i + 1 < length; ++i) {
    const a: AutoMovieVector3Tuple = row[i]!;
    const b: AutoMovieVector3Tuple = row[i + 1]!;
    a[0] = mixCoordinate(a[0], b[0], t);
    a[1] = mixCoordinate(a[1], b[1], t);
    a[2] = mixCoordinate(a[2], b[2], t);
  }
}

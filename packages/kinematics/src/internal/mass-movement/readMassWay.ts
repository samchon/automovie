import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";

/** Where the mass is on its way at a second. */
export function readMassWay(
  way: readonly {
    readonly begin: number;
    readonly read: (seconds: number) => IMassPoint;
  }[],
  second: number,
  side: AutoMovieCompilerSide,
  piece = 0,
  after = way.length,
): IMassPoint {
  while (piece + 1 < after) {
    const mid = (piece + after) >>> 1;
    const begin = way[mid]!.begin;
    if (side === "left" ? begin < second : begin <= second) piece = mid;
    else after = mid;
  }
  return way[piece]!.read(second - way[piece]!.begin);
}

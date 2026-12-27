import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

export function polygonShortestEdge(
  polygon: readonly IAutoMovieVector2[],
): number {
  let shortest: number = Infinity;
  for (let index: number = 0; index < polygon.length; ++index) {
    const point: IAutoMovieVector2 = polygon[index]!;
    const next: IAutoMovieVector2 = polygon[(index + 1) % polygon.length]!;
    shortest = Math.min(
      shortest,
      hypotBinary64(next.x - point.x, next.y - point.y),
    );
  }
  return shortest;
}

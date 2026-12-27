import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

export function cutStation(
  points: readonly IAutoMovieVector2[],
  distance: number,
): IAutoMovieVector2 {
  if (distance === 0) return points[0]!;
  for (let i: number = 1; i < points.length; ++i) {
    const a: IAutoMovieVector2 = points[i - 1]!;
    const b: IAutoMovieVector2 = points[i]!;
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    const length: number = hypotBinary64(dx, dy);
    if (distance < length)
      return { x: a.x + dx * (distance / length), y: a.y + dy * (distance / length) };
    distance -= length;
  }
  return points[points.length - 1]!;
}

import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

export function cutLength(points: readonly IAutoMovieVector2[]): number {
  let length: number = 0;
  for (let i: number = 1; i < points.length; ++i)
    length +=
      hypotBinary64(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  return length;
}

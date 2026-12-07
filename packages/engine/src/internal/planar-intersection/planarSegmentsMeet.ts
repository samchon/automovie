import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { AutoMovieEnginePlanarEpsilon } from "../../geometry/AutoMovieEnginePlanarEpsilon";
import { planarCross } from "./planarCross";
import { straddles } from "./straddles";

export function planarSegmentsMeet(
  fromA: IAutoMoviePlanarPoint,
  toA: IAutoMoviePlanarPoint,
  fromB: IAutoMoviePlanarPoint,
  toB: IAutoMoviePlanarPoint,
): boolean {
  if (
    straddles(planarCross(fromB, toB, fromA), planarCross(fromB, toB, toA)) &&
    straddles(planarCross(fromA, toA, fromB), planarCross(fromA, toA, toB))
  )
    return true;
  const contacts: ReadonlyArray<
    readonly [
      IAutoMoviePlanarPoint,
      IAutoMoviePlanarPoint,
      IAutoMoviePlanarPoint,
    ]
  > = [
    [fromB, toB, fromA],
    [fromB, toB, toA],
    [fromA, toA, fromB],
    [fromA, toA, toB],
  ];
  return contacts.some(
    ([from, to, point]: readonly [
      IAutoMoviePlanarPoint,
      IAutoMoviePlanarPoint,
      IAutoMoviePlanarPoint,
    ]): boolean => {
      if (Math.abs(planarCross(from, to, point)) > AutoMovieEnginePlanarEpsilon)
        return false;
      const spanX: number = to.x - from.x;
      const spanY: number = to.y - from.y;
      const along: number =
        ((point.x - from.x) * spanX + (point.y - from.y) * spanY) /
        (spanX * spanX + spanY * spanY);
      return (
        along >= -AutoMovieEnginePlanarEpsilon &&
        along <= 1 + AutoMovieEnginePlanarEpsilon
      );
    },
  );
}

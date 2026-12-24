import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { segmentsMeet } from "./segmentsMeet";

/** Whether any edge of one ring touches or crosses any edge of the other, but for their rounding. */
export function ringsMeet(
  a: readonly IAutoMovieVector2[],
  b: readonly IAutoMovieVector2[],
): boolean {
  const rounding: number = planarRounding([...a, ...b], "x", "y");
  return a.some((from: IAutoMovieVector2, i: number): boolean =>
    b.some((start: IAutoMovieVector2, j: number): boolean =>
      segmentsMeet(from, a[(i + 1) % a.length]!, start, b[(j + 1) % b.length]!, rounding) !== null,
    ),
  );
}

import type { IAutoMovieVector2 } from "@automovie/interface";

import { segmentsTouch } from "../planar-outline/segmentsTouch";

/** Whether any edge of one ring touches or crosses any edge of the other. */
export function ringsMeet(
  a: readonly IAutoMovieVector2[],
  b: readonly IAutoMovieVector2[],
): boolean {
  return a.some((from: IAutoMovieVector2, i: number): boolean =>
    b.some((start: IAutoMovieVector2, j: number): boolean =>
      segmentsTouch(from, a[(i + 1) % a.length]!, start, b[(j + 1) % b.length]!),
    ),
  );
}

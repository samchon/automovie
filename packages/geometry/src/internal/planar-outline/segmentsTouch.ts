import type { IAutoMovieVector2 } from "@automovie/interface";

import { pointOnSegment } from "./pointOnSegment";
import { segmentsCross } from "./segmentsCross";

export function segmentsTouch(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  c: IAutoMovieVector2,
  d: IAutoMovieVector2,
): boolean {
  return (
    segmentsCross(a, b, c, d) ||
    pointOnSegment(a, c, d) ||
    pointOnSegment(b, c, d) ||
    pointOnSegment(c, a, b) ||
    pointOnSegment(d, a, b)
  );
}

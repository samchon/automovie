import type { AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64 } from "@automovie/interface";

import { at } from "./at";

/** Sample a closed polyline at evenly spaced phases from an offset. */
export function sample(
  c: IAutoMovieContourLoftCurves64.ICurve,
  count: number,
  offset: number = 0,
): AutoMovieVector3Tuple[] {
  return Array.from(
    { length: count },
    (_: unknown, i: number): AutoMovieVector3Tuple =>
      at(c, i / count + offset),
  );
}

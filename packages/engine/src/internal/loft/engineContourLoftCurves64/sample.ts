import type { AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64 } from "@automovie/interface";

import { at } from "./at";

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

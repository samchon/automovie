import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { at } from "./at";

/** Sample a closed polyline at evenly spaced phases from an offset. */
export function sample(
  c: IAutoMovieContourLoftCurves64.ICurve,
  count: number,
  offset: number = 0,
): AutoMovieVector3Tuple[] {
  return Array.from(
    { length: count },
    (_: unknown, i: number): AutoMovieVector3Tuple => at(c, i / count + offset),
  );
}

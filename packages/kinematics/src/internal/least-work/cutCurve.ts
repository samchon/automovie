import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveKnots } from "./curveKnots";
import { rewriteCurve } from "./rewriteCurve";

/** Take what a curve does between two seconds, the second one later. */
export function cutCurve(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
): IAutoMovieStagedCurve {
  const inner: number[] = curveKnots(curve).filter(
    (second: number): boolean => second > start && second < end,
  );
  return rewriteCurve(curve, Float64Array.of(start, ...inner, end));
}

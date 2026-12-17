import type { IAutoMovieSpline } from "@automovie/interface";

import { TENSION_BRACKET_SETTLE } from "./TENSION_BRACKET_SETTLE";
import { TENSION_SEARCH_MOST } from "./TENSION_SEARCH_MOST";
import { solveTensionSecondDerivatives } from "./solveTensionSecondDerivatives";
import { tensionSplineAdmits } from "./tensionSplineAdmits";

/** Choose the sampled-policy tension and solve the knots' second derivatives. */
export function fitTensionSpline(
  xs: ArrayLike<number>,
  ys: ArrayLike<number>,
  n: number,
  period: number,
  m: IAutoMovieSpline.IFitM,
  scratch: IAutoMovieSpline.IFitScratch,
): number {
  if (n < 3 && period === 0) {
    for (let k: number = 0; k < n; ++k) m[k] = 0;
    return 0;
  }
  if (n < 2) {
    if (n === 1) m[0] = 0;
    return 0;
  }
  if (tensionSplineAdmits(xs, ys, n, period, 0, m, scratch)) return 0;
  let low: number = 0;
  let high: number = 0.5;
  while (!tensionSplineAdmits(xs, ys, n, period, high, m, scratch)) {
    low = high;
    if (high >= TENSION_SEARCH_MOST) return high;
    high = Math.min(TENSION_SEARCH_MOST, 2 * high);
  }
  for (let k: number = 0; k < TENSION_BRACKET_SETTLE; ++k) {
    const middle: number = (low + high) / 2;
    if (tensionSplineAdmits(xs, ys, n, period, middle, m, scratch))
      high = middle;
    else low = middle;
  }
  solveTensionSecondDerivatives(xs, ys, n, period, high, m, scratch);
  return high;
}

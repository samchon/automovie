import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IAutoMovieSpline } from "@automovie/interface";

import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { TENSION_BRACKET_SETTLE } from "./TENSION_BRACKET_SETTLE";
import { TENSION_SEARCH_MOST } from "./TENSION_SEARCH_MOST";
import { solveTensionSecondDerivatives } from "./solveTensionSecondDerivatives";
import { tensionSplineAdmits } from "./tensionSplineAdmits";

/** Choose the tension that keeps every segment near its knots and solve the knots' second derivatives. */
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
  const tension: number = bracketedBisection(
    (trial: number): boolean =>
      !tensionSplineAdmits(xs, ys, n, period, trial, m, scratch),
    low,
    high,
    (high - low) * powBinary64(2, 0.5 - TENSION_BRACKET_SETTLE),
  );
  solveTensionSecondDerivatives(xs, ys, n, period, tension, m, scratch);
  return tension;
}

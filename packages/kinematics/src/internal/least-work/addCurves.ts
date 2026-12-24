import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveKnots } from "./curveKnots";
import { rewriteCurve } from "./rewriteCurve";

/**
 * Add two curves of one kind. Between the knots of both the sum is one cubic again, so it
 * is exact.
 */
export function addCurves(
  first: IAutoMovieStagedCurve,
  second: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  const seconds: number[] = [...curveKnots(first), ...curveKnots(second)].sort(
    (a: number, b: number): number => a - b,
  );
  const times: Float64Array = Float64Array.from(
    seconds.filter(
      (value: number, index: number): boolean => index === 0 || value !== seconds[index - 1],
    ),
  );
  const sum: IAutoMovieStagedCurve = rewriteCurve(first, times);
  const added: IAutoMovieStagedCurve = rewriteCurve(second, times);
  return {
    ...sum,
    coefficients: sum.coefficients.map(
      (value: number, index: number): number => value + added.coefficients[index]!,
    ),
  };
}

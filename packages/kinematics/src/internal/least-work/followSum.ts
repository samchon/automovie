import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveEnd } from "../staged-motion/curveEnd";
import { readKnot } from "./readKnot";
import { curveKnots } from "./curveKnots";
import { rewriteCurve } from "./rewriteCurve";

/**
 * Lay a coordinate as a constant and other ones, each times its factor.
 *
 * Between the knots of all of them it is one cubic, so it is exact.
 *
 * @param curves At least one.
 */
export function followSum(
  curves: readonly IAutoMovieStagedCurve[],
  factors: readonly number[],
  constant: number,
): IAutoMovieStagedCurve {
  const seconds: number[] = curves.flatMap(curveKnots).sort(
    (a: number, b: number): number => a - b,
  );
  const times: Float64Array = Float64Array.from(
    seconds.filter(
      (second: number, index: number): boolean => index === 0 || second !== seconds[index - 1],
    ),
  );
  const coefficients: Float64Array = new Float64Array(4 * (times.length - 1));
  for (let at: number = 0; at < coefficients.length; at += 4)
    coefficients[at] = constant;
  for (const [index, curve] of curves.entries())
    for (const [at, one] of rewriteCurve(curve, times).coefficients.entries())
      coefficients[at]! +=
      factors[index]! * one;
  const stop = times.at(-1)!;
  const terminal = curves.some((curve) => curve.terminal && curveEnd(curve) === stop)
    ? Float64Array.of(curves.reduce((sum, curve, i) =>
        sum + factors[i]! * readKnot.scalarValue(curve, stop, "right"), constant))
    : undefined;
  return { kind: "scalar", width: 1, times, coefficients, ...(terminal && { terminal }) };
}

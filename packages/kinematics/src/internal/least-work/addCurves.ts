import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveKnots } from "./curveKnots";
import { rewriteCurve } from "./rewriteCurve";

/**
 * Add two curves of one kind on their common knots. Preserve a shared stop when
 * rounding the summed coefficients would give the end a speed of its own.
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
  const a: IAutoMovieStagedCurve = rewriteCurve(first, times);
  const b: IAutoMovieStagedCurve = rewriteCurve(second, times);
  const coefficients: Float64Array = a.coefficients.map(
    (value: number, index: number): number => value + b.coefficients[index]!,
  );
  for (let piece = 0; piece + 1 < times.length; ++piece) {
    const duration: number = times[piece + 1]! - times[piece]!;
    for (let axis = 0; axis < a.width; ++axis) {
      const at: number = 4 * (piece * a.width + axis);
      if (
        Cubic.cubicRate(a.coefficients, at, duration) !== 0 ||
        Cubic.cubicRate(b.coefficients, at, duration) !== 0
      ) continue;
      const residual: number = Cubic.cubicRate(coefficients, at, duration);
      if (residual === 0) continue;
      // The quadratic term contributes twice its coefficient times the duration
      // to the final rate. Adjusting it leaves the starting value and rate intact.
      const original: number = coefficients[at + 2]!;
      coefficients[at + 2] = original - residual / (2 * duration);
      if (Cubic.cubicRate(coefficients, at, duration) !== 0)
        coefficients[at + 2] = original;
    }
  }
  return { ...a, coefficients };
}

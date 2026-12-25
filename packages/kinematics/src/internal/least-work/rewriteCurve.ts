import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveStretch } from "./curveStretch";

/**
 * Write a curve on other knots, which hold all of its own between their ends.
 *
 * A piece that begins where it began before keeps its numbers to the last bit. Outside
 * the times of the curve its pieces stand still.
 */
export function rewriteCurve(
  curve: IAutoMovieStagedCurve,
  times: Float64Array,
): IAutoMovieStagedCurve {
  const coefficients: Float64Array = new Float64Array(
    4 * curve.width * (times.length - 1),
  );
  for (let piece: number = 0; piece < times.length - 1; ++piece)
    coefficients.set(
      curveStretch(curve, { start: times[piece]!, end: times[piece + 1]! })!.coefficients,
      4 * curve.width * piece,
    );
  return { kind: curve.kind, width: curve.width, times, coefficients };
}

import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { coverTime } from "../curve-writing/coverTime";
import { curveEnd } from "../staged-motion/curveEnd";

/**
 * Write curves that follow each other in time as one. Between two of them the value of
 * the earlier one stays.
 */
export function chainCurves(
  curves: readonly IAutoMovieStagedCurve[],
): IAutoMovieStagedCurve {
  if (curves.length === 1) return curves[0]!;
  // Corrections already cover adjacent intervals. Only gaps, overlaps or
  // repeated pieces need a new list with their spans laid out.
  let changed: IAutoMovieStagedCurve[] | undefined;
  let pieces = 0;
  for (let index = 0; index < curves.length; ++index) {
    const curve = curves[index]!;
    const last = curve.times.at(-1)!;
    const repeated = curve.repeats !== undefined;
    const end = curves[index +
      1]?.times[0] ??
      (repeated ? curveEnd(curve) : last);
    let part = curve;
    if (repeated || end !== last) {
      changed ??= curves.slice();
      part = coverTime(curve, { start: curve.times[0]!, end });
      changed[index] = part;
    }
    pieces += part.times.length - 1;
  }
  const parts = changed ?? curves;
  const times: Float64Array = new Float64Array(pieces + 1);
  const coefficients: Float64Array = new Float64Array(
    4 * parts[0]!.width * pieces,
  );
  let piece: number = 0;
  let at: number = 0;
  for (const part of parts) {
    // The first knot of the next curve takes the place of the last one.
    times.set(part.times, piece);
    coefficients.set(part.coefficients, at);
    piece += part.times.length - 1;
    at += part.coefficients.length;
  }
  // Only the final right limit survives the join.
  return { ...parts.at(-1)!, times, coefficients };
}

import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { coverTime } from "../curve-writing/coverTime";

/**
 * Write curves that follow each other in time as one. Between two of them the value of
 * the earlier one stays.
 */
export function chainCurves(
  curves: readonly IAutoMovieStagedCurve[],
): IAutoMovieStagedCurve {
  const parts: IAutoMovieStagedCurve[] = curves.map(
    (curve: IAutoMovieStagedCurve, index: number): IAutoMovieStagedCurve => {
      const next: IAutoMovieStagedCurve | undefined = curves[index + 1];
      return coverTime(curve, {
        start: curve.times[0]!,
        end: next ? next.times[0]! : curve.times.at(-1)!,
      });
    },
  );
  if (parts.length === 1) return parts[0]!;
  const pieces: number = parts.reduce((sum: number, { times }): number => sum + times.length - 1, 0);
  const times: Float64Array = new Float64Array(pieces + 1);
  const coefficients: Float64Array = new Float64Array(4 * parts[0]!.width * pieces);
  let piece: number = 0;
  let at: number = 0;
  for (const part of parts) {
    // The first knot of the next curve takes the place of the last one.
    times.set(part.times, piece);
    coefficients.set(part.coefficients, at);
    piece += part.times.length - 1;
    at += part.coefficients.length;
  }
  return { ...parts[0]!, times, coefficients };
}

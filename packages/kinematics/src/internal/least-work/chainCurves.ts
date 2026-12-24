import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { cutCurve } from "./cutCurve";

/**
 * Write curves that follow each other in time as one. Between two of them the value of
 * the earlier one stays.
 */
export function chainCurves(curves: readonly IAutoMovieStagedCurve[]): IAutoMovieStagedCurve {
  const parts: IAutoMovieStagedCurve[] = curves.map(
    (curve: IAutoMovieStagedCurve, index: number): IAutoMovieStagedCurve =>
      cutCurve(curve, curve.times[0]!, curves[index + 1]?.times[0] ?? curve.times.at(-1)!),
  );
  return {
    ...parts[0]!,
    times: Float64Array.of(
      ...parts.flatMap(({ times }: IAutoMovieStagedCurve): number[] => Array.from(times.subarray(0, -1))),
      parts.at(-1)!.times.at(-1)!,
    ),
    coefficients: Float64Array.from(
      parts.flatMap(({ coefficients }: IAutoMovieStagedCurve): number[] => Array.from(coefficients)),
    ),
  };
}

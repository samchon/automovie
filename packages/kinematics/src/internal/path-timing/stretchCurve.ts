import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The same curve with its time, counted from 0, multiplied by a factor. */
export function stretchCurve(
  curve: IAutoMovieStagedCurve,
  factor: number,
): IAutoMovieStagedCurve {
  const scales: readonly number[] = [
    1,
    factor,
    factor * factor,
    factor * factor * factor,
  ];
  return {
    ...curve,
    times: curve.times.map((second) => second * factor),
    coefficients: curve.coefficients.map((one, at) => one / scales[at % 4]!),
  };
}

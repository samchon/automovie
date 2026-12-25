import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** A curve times a number. */
export function scalePieces(
  curve: IAutoMovieStagedCurve,
  factor: number,
): IAutoMovieStagedCurve {
  return factor === 1
    ? curve
    : {
        ...curve,
        coefficients: curve.coefficients.map(
          (one: number): number => factor * one,
        ),
      };
}

import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** A curve times a number. */
export function scalePieces(
  curve: IAutoMovieStagedCurve,
  factor: number,
): IAutoMovieStagedCurve {
  if (factor === 1) return curve;
  return {
    ...curve,
    coefficients: curve.coefficients.map(
      (one: number): number => factor * one,
    ),
    ...(curve.terminal && { terminal: curve.terminal.map((value) => factor * value) }),
    ...(curve.repeats === undefined
      ? {}
      : {
          repeats: {
            count: curve.repeats.count,
            rise: curve.repeats.rise.map((one: number): number => factor * one),
          },
        }),
  };
}

import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The same curve some seconds later. */
export function shiftPieces(
  curve: IAutoMovieStagedCurve,
  seconds: number,
): IAutoMovieStagedCurve {
  return seconds === 0
    ? curve
    : {
        ...curve,
        times: curve.times.map((one: number): number => one + seconds),
      };
}

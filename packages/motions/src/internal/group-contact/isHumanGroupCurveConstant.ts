import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

export function isHumanGroupCurveConstant(
  curve: IAutoMovieMotionHumanPreparedCurve,
): boolean {
  return curve.degree === 0 && curve.times.length === 1;
}

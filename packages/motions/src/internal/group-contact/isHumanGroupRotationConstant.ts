import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { isHumanGroupCurveConstant } from "./isHumanGroupCurveConstant";

/** A rotation vector on one cell is fixed when its higher powers vanish. */
export function isHumanGroupRotationConstant(
  curve: IAutoMovieMotionHumanPreparedCurve,
): boolean {
  const stride: number = curve.degree + 1;
  if (isHumanGroupCurveConstant(curve)) return true;
  if (curve.times.length === 2)
    return (
      curve.coefficients.length === 3 * stride &&
      curve.coefficients.every(
        (value, index): boolean =>
          index % stride === 0 || value === 0,
      )
    );
  const origins: readonly number[] | undefined = curve.origins;
  return origins !== undefined &&
    curve.coefficients.every((value): boolean => value === 0) &&
    curve.times.slice(2).every((_, cell): boolean =>
      [1, -1].some((sign): boolean =>
        origins.slice(4 * (cell + 1), 4 * (cell + 2)).every(
          (value, i): boolean => value === sign * origins[i]!,
        ),
      ),
    );
}

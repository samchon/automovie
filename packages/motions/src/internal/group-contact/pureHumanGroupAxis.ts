import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import type { HumanGroupWorldAxis } from "./HumanGroupWorldAxis";

/** A placed curve's quaternion origins and rotation vectors share one axis. */
export function pureHumanGroupAxis(
  curve: IAutoMovieMotionHumanPreparedCurve,
  axis: HumanGroupWorldAxis,
): boolean {
  const stride: number = curve.degree + 1;
  return (
    curve.origins !== undefined &&
    curve.origins.every(
      (value, index) => index % 4 === axis || index % 4 === 3 || value === 0,
    ) &&
    curve.coefficients.every(
      (value, index) => Math.floor(index / stride) % 3 === axis || value === 0,
    )
  );
}

import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/** Fixed terms and equal values at every key hold a vector or root attitude. */
export function isHumanBearingCurveFixed({
  times, width, degree, coefficients, origins,
}: IAutoMovieMotionHumanPreparedCurve): boolean {
  if (times.length === 1) return true;
  const stride: number = degree + 1;
  const cellWidth: number = (width === 4 ? 3 : width) * stride;
  return (
    coefficients.every((value, index): boolean =>
      value === (index % stride === 0 ? coefficients[index % cellWidth] : 0),
    ) &&
    (width !== 4 ||
      origins?.every((value, index): boolean => value === origins[index % 4]) === true)
  );
}

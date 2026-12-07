import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Reads a fixed or single affine cell's coefficients on the film clock. */
export function affineRate(
  { times, degree, coefficients }: IAutoMovieMotionHumanPreparedCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieVector3 | undefined {
  if (times.length === 1 || end <= times[0]! || times.at(-1)! <= start)
    return { x: 0, y: 0, z: 0 };
  if (times.length !== 2 || start < times[0]! || times[1]! < end)
    return undefined;
  const stride: number = degree + 1;
  if (
    coefficients.some(
      (coefficient, index) => index % stride > 1 && coefficient !== 0,
    )
  )
    return undefined;
  return degree === 0
    ? { x: 0, y: 0, z: 0 }
    : {
        x: coefficients[1]!,
        y: coefficients[stride + 1]!,
        z: coefficients[2 * stride + 1]!,
      };
}

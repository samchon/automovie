import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/** Repeat one beat's coefficients on a shared clock without fitting again. */
export function prepareFootBounceRepeat(
  times: readonly number[],
  beats: number,
): (
  curve: IAutoMovieMotionHumanPreparedCurve,
) => IAutoMovieMotionHumanPreparedCurve {
  return (
    curve: IAutoMovieMotionHumanPreparedCurve,
  ): IAutoMovieMotionHumanPreparedCurve => {
    const coefficients: number[] = [];
    const origins: number[] | undefined = curve.origins === undefined
      ? undefined
      : [];
    for (let beat: number = 0; beat < beats; ++beat) {
      coefficients.push(...curve.coefficients);
      if (curve.origins !== undefined) origins?.push(...curve.origins);
    }
    return {
      ...curve,
      times,
      coefficients,
      ...(origins === undefined ? {} : { origins }),
    };
  };
}

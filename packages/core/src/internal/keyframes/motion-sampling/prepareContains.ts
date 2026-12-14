import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Bind exact half-open membership on one clock. */
export function prepareContains(
  interval: IAutoMovieMotionInterval,
): (t: number) => boolean {
  const { start, end }: IAutoMovieMotionInterval = interval;
  return (t: number): boolean => start <= t && t < end;
}

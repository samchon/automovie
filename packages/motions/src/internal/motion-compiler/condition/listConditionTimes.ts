import type { IAutoMovieMotionConditionVerdict } from "@automovie/interface";

/** The seconds read from a window's first to its last, one step apart. */
export function listConditionTimes(
  { from, to }: IAutoMovieMotionConditionVerdict.IInterval,
  step: number,
): number[] {
  const times: number[] = [];
  for (let k: number = 0; from + k * step < to; ++k) times.push(from + k * step);
  times.push(to);
  return times;
}

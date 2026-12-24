import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** The parts of some times that lie in another one, without those that only touch it. */
export function clipTimes(
  times: readonly IAutoMovieMotionInterval[],
  { start, end }: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionInterval[] {
  return times.flatMap((one) => {
    const part: IAutoMovieMotionInterval = {
      start: Math.max(one.start, start),
      end: Math.min(one.end, end),
    };
    const isInstant: boolean = part.start === part.end && (one.start === one.end || start === end);
    return part.start < part.end || isInstant ? [part] : [];
  });
}

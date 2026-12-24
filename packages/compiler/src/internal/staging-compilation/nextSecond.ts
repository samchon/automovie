import type { IAutoMovieResolvedSchedule } from "@automovie/interface";

/** The second of the next moment behind another one, or infinity behind the last one. */
export function nextSecond(
  { seconds }: Pick<IAutoMovieResolvedSchedule, "seconds">,
  second: number,
): number {
  return seconds.reduce(
    (next, one) => (one > second && one < next ? one : next),
    Infinity,
  );
}

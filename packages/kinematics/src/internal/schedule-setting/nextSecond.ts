import type { IAutoMovieResolvedSchedule } from "@automovie/interface";

/** The second of the next moment behind another one, or infinity behind the last one. */
export function nextSecond(
  { seconds }: Pick<IAutoMovieResolvedSchedule, "seconds">,
  second: number,
): number {
  let next: number = Infinity;
  for (let i: number = 0; i < seconds.length; ++i) {
    const one: number = seconds[i]!;
    if (one > second && one < next) next = one;
  }
  return next;
}

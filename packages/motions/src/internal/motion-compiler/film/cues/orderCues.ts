import type { IAutoMovieScheduleCue } from "@automovie/interface";

/** Order cues by film second, keeping the given order at equal seconds. */
export function orderCues(
  cues: readonly IAutoMovieScheduleCue[],
): IAutoMovieScheduleCue[] {
  // The language's sort is stable.
  return [...cues].sort(
    (a: IAutoMovieScheduleCue, b: IAutoMovieScheduleCue): number =>
      a.time - b.time,
  );
}

import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * Select a binding's worlds from its prop's worlds by one merge walk.
 *
 * @param seconds The prop's ascending unique sampled seconds.
 * @param worlds The prop's world transform at each of `seconds`.
 * @param times The binding's ascending seconds, a subset of `seconds`.
 * @returns The prop's world transform at each of `times`, by index.
 */
export function selectPracticalPropWorlds(
  seconds: readonly number[],
  worlds: readonly IAutoMovieTransform[],
  times: readonly number[],
): IAutoMovieTransform[] {
  const selected: IAutoMovieTransform[] = [];
  let at: number = 0;
  for (const time of times) {
    while (seconds[at] !== time) ++at;
    selected.push(worlds[at]!);
  }
  return selected;
}

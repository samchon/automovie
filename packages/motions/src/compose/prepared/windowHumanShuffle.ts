import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanShuffle } from "./IHumanShuffle";

/*
 * A foot's window in a step, seconds; none for a foot that stays.
 */
export function windowHumanShuffle(
  shuffle: IHumanShuffle,
  side: AutoMovieHumanSide,
  index: number,
): readonly [number, number] | undefined {
  const shift: number = index * shuffle.span;
  if (side === shuffle.pivot)
    return [shuffle.lift + shift, shuffle.lift + shift + shuffle.span];
  if (side === shuffle.first)
    return [shuffle.lift + shift, shuffle.land + shift];
  return shuffle.trail === undefined
    ? undefined
    : [shuffle.trail[0] + shift, shuffle.trail[1] + shift];
}

import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanShuffle } from "./IHumanShuffle";

/*
 * A foot's window in a step, seconds; none for a foot that stays.
 */
export function prepareWindowHumanShuffle(
  shuffle: IHumanShuffle,
  side: AutoMovieHumanSide,
): (index: number) => IHumanShuffle.ISpan | undefined {
  const { lift, land, span, trail }: IHumanShuffle = shuffle;
  if (side === shuffle.pivot)
    return (index: number): IHumanShuffle.ISpan => {
      const shift: number = index * span;
      return { start: lift + shift, end: lift + shift + span };
    };
  if (side === shuffle.first)
    return (index: number): IHumanShuffle.ISpan => {
      const shift: number = index * span;
      return { start: lift + shift, end: land + shift };
    };
  if (trail === undefined) return (): undefined => undefined;
  return (index: number): IHumanShuffle.ISpan => {
    const shift: number = index * span;
    return { start: trail.start + shift, end: trail.end + shift };
  };
}

import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IStaggerRecoveryFoot } from "./IStaggerRecoveryFoot";
import type { IStaggerRecoveryStep } from "./IStaggerRecoveryStep";

/**
 * Prepare one foot's steps to be read by the second.
 *
 * A foot's steps follow one another in time, so a second finds its step on
 * the starts and landings.
 *
 * @param steps The recovery's steps, in order.
 * @param side The stepping foot.
 * @returns The foot's reader.
 */
export function prepareStaggerRecoveryFoot(
  steps: readonly IStaggerRecoveryStep[],
  side: AutoMovieHumanSide,
): IStaggerRecoveryFoot {
  const places: number[] = [];
  steps.forEach((step: IStaggerRecoveryStep, place: number): void => {
    if (step.side === side) places.push(place);
  });
  const start = (index: number): number => steps[places[index]!]!.start;
  const land = (index: number): number => steps[places[index]!]!.land;
  const afterStart: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(places.length, start);
  const afterLand: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(places.length, land);
  function landed(t: number): number | undefined {
    return places[afterLand(t) - 1];
  }
  return {
    steps: places.map((place: number): IStaggerRecoveryStep => steps[place]!),
    started: (t: number): number | undefined =>
      places[afterStart(t) - 1],
    landed,
    swinging: (t: number): number | undefined => {
      const place: number | undefined =
        places[afterLand(t)];
      return place !== undefined && steps[place]!.start <= t
        ? place
        : undefined;
    },
    touching: (t: number): number | undefined => {
      const place: number | undefined = landed(t);
      return place !== undefined && steps[place]!.land === t
        ? place
        : undefined;
    },
  };
}

import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkLocomoteSwingsSwing } from "../walking-terrain/IWalkLocomoteSwingsSwing";
import type { IWalkLocomoteSwingPlaces } from "./IWalkLocomoteSwingPlaces";

/**
 * Index prepared swings by each footfall's place in its foot's schedule.
 */
export function walkLocomoteSwingPlaces(
  swings: readonly IWalkLocomoteSwingsSwing[],
): IWalkLocomoteSwingPlaces {
  const places: Record<AutoMovieHumanSide, (number | undefined)[]> = {
    left: [],
    right: [],
  };
  swings.forEach(({ side, place }, index) => {
    places[side][place] ??= index;
  });
  return places;
}

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { closedCofferScenicContainerConstruction } from "./closedCofferScenicContainerConstruction";

import { AutoMovieArchetypePlankCoffer } from "../../props/AutoMovieArchetypePlankCoffer";

/** Build a plank coffer with a projecting lid at the drawn overall height. */
export function createPlankCofferArchetype(
  params: AutoMovieArchetypePlankCoffer.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePlankCoffer.Affordance,
  AutoMovieArchetypePlankCoffer.Dimension
> {
  return closedCofferScenicContainerConstruction(params, seed);
}

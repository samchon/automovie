import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { closedCoffer } from "./ScenicContainerConstruction";

import { AutoMovieArchetypePlankCoffer } from "../../props/AutoMovieArchetypePlankCoffer";

export function createPlankCofferArchetype(
  params: AutoMovieArchetypePlankCoffer.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePlankCoffer.Affordance,
  AutoMovieArchetypePlankCoffer.Dimension
> {
  return closedCoffer(params, seed);
}

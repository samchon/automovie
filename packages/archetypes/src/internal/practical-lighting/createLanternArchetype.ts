import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { lanternPracticalLightConstruction } from "./lanternPracticalLightConstruction";

import type { AutoMovieArchetypeLantern } from "../../props/AutoMovieArchetypeLantern";

/** Build a hurricane lantern standing at model Y zero with its bail raised. */
export function createLanternArchetype(
  params: AutoMovieArchetypeLantern.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLantern.Affordance,
  AutoMovieArchetypeLantern.Dimension
> {
  return lanternPracticalLightConstruction(params, seed);
}

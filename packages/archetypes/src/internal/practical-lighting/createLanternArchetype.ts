import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { lantern } from "./PracticalLightConstruction";

import { AutoMovieArchetypeLantern } from "../../props/AutoMovieArchetypeLantern";

/** Build a hurricane lantern standing at model Y zero with its bail raised. */
export function createLanternArchetype(
  params: AutoMovieArchetypeLantern.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLantern.Affordance,
  AutoMovieArchetypeLantern.Dimension
> {
  return lantern(params, seed);
}

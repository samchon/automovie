import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { pendantPracticalLightConstruction } from "./pendantPracticalLightConstruction";

import type { AutoMovieArchetypePendantLamp } from "../../props/AutoMovieArchetypePendantLamp";

/** Build a pendant suspended from a ceiling hook at the model origin. */
export function createPendantLampArchetype(
  params: AutoMovieArchetypePendantLamp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePendantLamp.Affordance,
  AutoMovieArchetypePendantLamp.Dimension
> {
  return pendantPracticalLightConstruction(params, seed);
}

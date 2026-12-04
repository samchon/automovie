import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { standing } from "./PracticalLightConstruction";

import { AutoMovieArchetypeStandingLamp } from "../../props/AutoMovieArchetypeStandingLamp";

export function createStandingLampArchetype(
  params: AutoMovieArchetypeStandingLamp.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStandingLamp.Affordance,
  AutoMovieArchetypeStandingLamp.Dimension
> {
  return standing(params.kind, params, seed);
}

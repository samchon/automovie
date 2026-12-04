import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { pendant } from "./PracticalLightConstruction";

import { AutoMovieArchetypePendantLamp } from "../../props/AutoMovieArchetypePendantLamp";

export function createPendantLampArchetype(
  params: AutoMovieArchetypePendantLamp.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePendantLamp.Affordance,
  AutoMovieArchetypePendantLamp.Dimension
> {
  return pendant(params, seed);
}

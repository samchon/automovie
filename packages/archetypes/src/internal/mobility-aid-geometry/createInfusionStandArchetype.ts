import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { infusionStand } from "./MobilityAidConstruction";

import { AutoMovieArchetypeInfusionStand } from "../../props/AutoMovieArchetypeInfusionStand";

export function createInfusionStandArchetype(
  params: AutoMovieArchetypeInfusionStand.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeInfusionStand.Affordance,
  AutoMovieArchetypeInfusionStand.Dimension
> {
  return infusionStand(params, seed);
}

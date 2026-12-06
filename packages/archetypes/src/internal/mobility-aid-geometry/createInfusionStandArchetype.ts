import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { infusionStandMobilityAidConstruction } from "./infusionStandMobilityAidConstruction";

import type { AutoMovieArchetypeInfusionStand } from "../../props/AutoMovieArchetypeInfusionStand";

/** A mobile infusion stand with a tube grip and a top bag hook. */
export function createInfusionStandArchetype(
  params: AutoMovieArchetypeInfusionStand.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeInfusionStand.Affordance,
  AutoMovieArchetypeInfusionStand.Dimension
> {
  return infusionStandMobilityAidConstruction(params, seed);
}

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { caneMobilityAidConstruction } from "./caneMobilityAidConstruction";

import type { AutoMovieArchetypeCane } from "../../props/AutoMovieArchetypeCane";

/** An offset walking cane with a handle over its shaft and a downward floor tip. */
export function createCaneArchetype(
  params: AutoMovieArchetypeCane.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCane.Affordance,
  AutoMovieArchetypeCane.Dimension
> {
  return caneMobilityAidConstruction(params, seed);
}

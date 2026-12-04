import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { cane } from "./MobilityAidConstruction";

import { AutoMovieArchetypeCane } from "../../props/AutoMovieArchetypeCane";

export function createCaneArchetype(
  params: AutoMovieArchetypeCane.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCane.Affordance,
  AutoMovieArchetypeCane.Dimension
> {
  return cane(params, seed);
}

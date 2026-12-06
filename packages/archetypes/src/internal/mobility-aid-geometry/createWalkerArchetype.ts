import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { walkerMobilityAidConstruction } from "./walkerMobilityAidConstruction";

import type { AutoMovieArchetypeWalker } from "../../props/AutoMovieArchetypeWalker";

/**
 * A four-legged walking frame with a paired hand-grip and a central floor
 * reference.
 */
export function createWalkerArchetype(
  params: AutoMovieArchetypeWalker.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWalker.Affordance,
  AutoMovieArchetypeWalker.Dimension
> {
  return walkerMobilityAidConstruction(params, seed);
}

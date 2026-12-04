import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createClimbingRope } from "./createClimbingRope";

import { AutoMovieArchetypeClimbingRope } from "../../gym/AutoMovieArchetypeClimbingRope";

export function createClimbingRopeArchetype(
  params: AutoMovieArchetypeClimbingRope.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeClimbingRope.Affordance,
  AutoMovieArchetypeClimbingRope.Dimension
> {
  return createClimbingRope(params, seed);
}

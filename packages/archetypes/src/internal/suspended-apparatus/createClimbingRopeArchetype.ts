import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createClimbingRope } from "./createClimbingRope";

import { AutoMovieArchetypeClimbingRope } from "../../gym/AutoMovieArchetypeClimbingRope";

/**
 * A climbing rope hanging from an overhead anchor, as in a gym or from a
 * hovering helicopter's boom.
 */
export function createClimbingRopeArchetype(
  params: AutoMovieArchetypeClimbingRope.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeClimbingRope.Affordance,
  AutoMovieArchetypeClimbingRope.Dimension
> {
  return createClimbingRope(params, seed);
}

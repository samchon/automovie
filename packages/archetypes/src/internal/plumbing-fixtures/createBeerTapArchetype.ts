import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createBeerTap } from "./createBeerTap";

import { AutoMovieArchetypeBeerTap } from "../../architecture/AutoMovieArchetypeBeerTap";

/**
 * A two-faucet beer tower on a bar counter: a column on a round base under a
 * tee head, a standard faucet out of each side of the head's front.
 */
export function createBeerTapArchetype(
  params: AutoMovieArchetypeBeerTap.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBeerTap.Affordance,
  AutoMovieArchetypeBeerTap.Dimension
> {
  return createBeerTap(params, seed);
}

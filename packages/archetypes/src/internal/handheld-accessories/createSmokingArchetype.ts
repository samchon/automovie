import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { SmokingRecipe } from "./SmokingRecipe";

import { AutoMovieArchetypeSmoking } from "../../props/AutoMovieArchetypeSmoking";

/** Read a saved smoking prop recipe and call the producer for its kind. */
export function createSmokingArchetype(
  params: AutoMovieArchetypeSmoking.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSmoking.Affordance,
  AutoMovieArchetypeSmoking.Dimension
> {
  const kind: AutoMovieArchetypeSmoking.Kind = params.kind;

  // The saved input spans every variant. The selected producer checks its original recipe.
  return SmokingRecipe.PRODUCERS[kind](params, seed);
}

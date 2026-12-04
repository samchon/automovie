import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { WearableRecipe } from "./WearableRecipe";

import { AutoMovieArchetypeWearable } from "../../props/AutoMovieArchetypeWearable";

/** Build the named wearable selected by a saved recipe. */
export function createWearableArchetype(
  params: AutoMovieArchetypeWearable.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWearable.Affordance,
  AutoMovieArchetypeWearable.Dimension
> {
  const kind: AutoMovieArchetypeWearable.Kind = params.kind;

  // The saved input spans every variant. The selected producer checks its original recipe.
  return WearableRecipe.PRODUCERS[kind](params, seed);
}

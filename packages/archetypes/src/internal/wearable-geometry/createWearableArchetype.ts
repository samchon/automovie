import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";


import type { AutoMovieArchetypeWearable } from "../../props/AutoMovieArchetypeWearable";
import { WEARABLE_PRODUCERS } from "./WEARABLE_PRODUCERS";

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
  return WEARABLE_PRODUCERS[kind](params, seed);
}

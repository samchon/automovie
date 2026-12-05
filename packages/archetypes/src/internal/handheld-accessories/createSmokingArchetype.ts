import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";


import { AutoMovieArchetypeSmoking } from "../../props/AutoMovieArchetypeSmoking";
import { SMOKING_PRODUCERS } from "./SMOKING_PRODUCERS";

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
  return SMOKING_PRODUCERS[kind](params, seed);
}

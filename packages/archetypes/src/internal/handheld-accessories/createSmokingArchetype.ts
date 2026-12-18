import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { SMOKING_PRODUCERS } from "./SMOKING_PRODUCERS";

/** Read a saved smoking prop recipe and call the producer for its kind. */
export function createSmokingArchetype(
  params: AutoMovieArchetypeSmoking.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSmoking.Affordance,
  AutoMovieArchetypeSmoking.Dimension
> {
  const kind: AutoMovieArchetypeSmoking.Kind = params.kind;

  // The saved input spans every variant. The selected producer checks its original recipe.
  if (!Object.hasOwn(SMOKING_PRODUCERS, kind))
    return refuseArchetypeVariant("smoking", "kind", kind, SMOKING_PRODUCERS);
  return SMOKING_PRODUCERS[kind](params, seed);
}

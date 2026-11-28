import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import "../AutoMovieArchetypeCyclingHelmet";
import "../AutoMovieArchetypeHat";
import "../AutoMovieArchetypeSpectacles";
import "../AutoMovieArchetypeWatch";
import type { AutoMovieArchetypeWearable } from "../AutoMovieArchetypeWearable";
import { WearableRecipe } from "./WearableRecipe";
import "./WornPropDraw";

/*
 * Read a saved wearable recipe and call the producer for its kind.
 * Parameter params: The saved kind, fixed values, optional identifier and model
 * when applicable.
 * Parameter seed: The seed that draws the saved dimensions and model, or undefined
 * for the original defaults.
 * Returns: The selected prop in its original frame.
 * When the model or a fixed parameter lies
 * outside its admitted recipe.
 */
export function createWearable(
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

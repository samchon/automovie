import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypePaper } from "../../props/AutoMovieArchetypePaper";

import { StationeryRecipe } from "./StationeryRecipe";

import { AutoMovieArchetypeStationery } from "../../props/AutoMovieArchetypeStationery";

/** Build a saved book, sheet, pen, clipboard or folded map. */
export function createStationeryArchetype(
  params: AutoMovieArchetypeStationery.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStationery.Affordance,
  AutoMovieArchetypeStationery.Dimension
> {
  const kind: AutoMovieArchetypeStationery.Kind = params.kind;
  if (kind === "paper" || kind === "map")
    return AutoMovieArchetypePaper.create(
      { ...params, format: StationeryRecipe.PRODUCER_VARIANTS[kind] },
      seed,
    );

  // The saved input spans every variant. The selected producer checks its original recipe.
  return StationeryRecipe.PRODUCERS[kind](params, seed);
}

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypePaper } from "../../props/AutoMovieArchetypePaper";


import { AutoMovieArchetypeStationery } from "../../props/AutoMovieArchetypeStationery";
import { STATIONERY_PRODUCERS } from "./STATIONERY_PRODUCERS";
import { STATIONERY_PRODUCER_VARIANTS } from "./STATIONERY_PRODUCER_VARIANTS";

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
      { ...params, format: STATIONERY_PRODUCER_VARIANTS[kind] },
      seed,
    );

  // The saved input spans every variant. The selected producer checks its original recipe.
  return STATIONERY_PRODUCERS[kind](params, seed);
}

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createInstrumentBuild as instrumentBuildCreate } from "./createInstrumentBuild";

import { sideDrumMarchingConstruction } from "../percussion-geometry/sideDrumMarchingConstruction";

import { AutoMovieArchetypeSideDrum } from "../../music/AutoMovieArchetypeSideDrum";

/** A side drum with separate batter-head and carrier contacts. */
export function createSideDrumArchetype(
  params: AutoMovieArchetypeSideDrum.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSideDrum.Affordance,
  AutoMovieArchetypeSideDrum.Dimension
> {
  return instrumentBuildCreate<AutoMovieArchetypeSideDrum.Affordance>(
    "sideDrum",
    "side drum",
    params,
    seed,
    sideDrumMarchingConstruction,
  );
}

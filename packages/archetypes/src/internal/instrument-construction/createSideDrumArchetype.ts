import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { create as instrumentBuildCreate } from "./InstrumentBuild";

import { sideDrum } from "../percussion-geometry/MarchingConstruction";

import { AutoMovieArchetypeSideDrum } from "../../music/AutoMovieArchetypeSideDrum";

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
    sideDrum,
  );
}

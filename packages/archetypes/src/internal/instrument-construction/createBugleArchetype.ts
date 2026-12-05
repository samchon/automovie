import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createInstrumentBuild as instrumentBuildCreate } from "./createInstrumentBuild";

import { bugleMarchingConstruction } from "../percussion-geometry/bugleMarchingConstruction";

import { AutoMovieArchetypeBugle } from "../../music/AutoMovieArchetypeBugle";

/** A bugle with a hand grip and lip socket. */
export function createBugleArchetype(
  params: AutoMovieArchetypeBugle.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBugle.Affordance,
  AutoMovieArchetypeBugle.Dimension
> {
  return instrumentBuildCreate<AutoMovieArchetypeBugle.Affordance>(
    "bugle",
    "bugle",
    params,
    seed,
    bugleMarchingConstruction,
  );
}

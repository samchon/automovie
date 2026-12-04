import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { create as instrumentBuildCreate } from "./InstrumentBuild";

import { violin } from "../stringed-instruments/StringedConstruction";

import { AutoMovieArchetypeViolin } from "../../music/AutoMovieArchetypeViolin";

/** A violin with four bowed-string contacts and a neck grasp. */
export function createViolinArchetype(
  params: AutoMovieArchetypeViolin.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeViolin.Affordance,
  AutoMovieArchetypeViolin.Dimension
> {
  return instrumentBuildCreate<AutoMovieArchetypeViolin.Affordance>(
    "violin",
    "violin",
    params,
    seed,
    violin,
  );
}

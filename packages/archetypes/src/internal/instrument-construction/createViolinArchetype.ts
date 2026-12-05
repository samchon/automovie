import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createInstrumentBuild as instrumentBuildCreate } from "./createInstrumentBuild";

import { violinStringedConstruction } from "../stringed-instruments/violinStringedConstruction";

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
    violinStringedConstruction,
  );
}

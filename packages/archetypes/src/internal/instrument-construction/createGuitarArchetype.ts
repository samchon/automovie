import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createInstrumentBuild as instrumentBuildCreate } from "./createInstrumentBuild";

import { guitarStringedConstruction } from "../stringed-instruments/guitarStringedConstruction";

import { AutoMovieArchetypeGuitar } from "../../music/AutoMovieArchetypeGuitar";

/** A steel-string guitar with numbered fret and string contacts. */
export function createGuitarArchetype(
  params: AutoMovieArchetypeGuitar.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeGuitar.Dimension
> {
  return instrumentBuildCreate<AutoMovieArchetypeGuitar.Affordance>(
    "guitar",
    "guitar",
    params,
    seed,
    guitarStringedConstruction,
  );
}

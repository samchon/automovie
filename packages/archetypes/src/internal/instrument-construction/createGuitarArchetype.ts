import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { create as instrumentBuildCreate } from "./InstrumentBuild";

import { guitar } from "../stringed-instruments/StringedConstruction";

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
    guitar,
  );
}

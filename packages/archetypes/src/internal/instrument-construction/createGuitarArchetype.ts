import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { declareGuitar } from "../stringed-instruments/declareGuitar";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";

/** A steel-string guitar with numbered fret and string contacts. */
export function createGuitarArchetype(
  params: AutoMovieArchetypeGuitar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  return declareGuitar(params, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: "guitar", options: INSTRUMENT_OPTIONS } },
  });
}

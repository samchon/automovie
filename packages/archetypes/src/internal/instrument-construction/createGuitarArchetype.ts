import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { declareGuitar } from "../stringed-instruments/declareGuitar";
import { INSTRUMENT_OPTIONS } from "./instrumentLimits";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { GUITAR_LAWS } from "./GUITAR_LAWS";

/** A steel-string guitar with numbered fret and string contacts. */
export function createGuitarArchetype(
  params: AutoMovieArchetypeGuitar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeGuitar.Dimension
> {
  return declareGuitar(params, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: "guitar", options: INSTRUMENT_OPTIONS } },
    laws: GUITAR_LAWS,
  });
}

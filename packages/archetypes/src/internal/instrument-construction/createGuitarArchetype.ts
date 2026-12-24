import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { GUITAR_BUILD } from "../stringed-instruments/GUITAR_BUILD";
import { declareGuitar } from "../stringed-instruments/declareGuitar";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import { guitarLaws } from "./guitarLaws";

/**
 * A steel-string guitar with numbered fret and string contacts, of the published
 * scale, nut and saddle or of its author's.
 */
export function createGuitarArchetype(
  params: AutoMovieArchetypeGuitar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  const build = { ...GUITAR_BUILD, ...params.build };
  const { bands, limits } = statedOrPublished(
    INSTRUMENT_OPTIONS.guitar.bands,
    INSTRUMENT_BUILD_UNITS,
    params,
  );
  return declareGuitar(params, build, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: "guitar",
        options: {
          ...INSTRUMENT_OPTIONS,
          guitar: {
            bands,
            limits: { ...INSTRUMENT_OPTIONS.guitar.limits, ...limits },
            laws: guitarLaws(build),
          },
        },
      },
    },
  });
}

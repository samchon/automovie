import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { carveInstrument } from "../stringed-instruments/carveInstrument";
import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { GUITAR_BUILD } from "../stringed-instruments/GUITAR_BUILD";
import { declareGuitar } from "../stringed-instruments/declareGuitar";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import type { InstrumentDimension } from "./InstrumentDimension";
import { guitarLaws } from "./guitarLaws";

/**
 * A steel-string guitar with numbered fret and string contacts, of the published
 * scale, nut and saddle or of its author's.
 */
export function createGuitarArchetype(
  { detail, ...params }: AutoMovieArchetypeGuitar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGuitar.Affordance,
  InstrumentDimension
> {
  const build = { ...GUITAR_BUILD, ...params.build };
  const model = declareGuitar(params, build, {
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
            bands: INSTRUMENT_OPTIONS.guitar.bands,
            limits: INSTRUMENT_OPTIONS.guitar.limits,
            laws: guitarLaws(build),
          },
        },
      },
    },
  });
  return carveInstrument(model, detail);
}

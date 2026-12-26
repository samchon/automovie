import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { declareUprightPiano } from "../keyboard-mechanisms/declareUprightPiano";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import type { InstrumentDimension } from "./InstrumentDimension";

/** An upright piano with articulating keys, fallboard, lid and pedals. */
export function createUprightPianoArchetype(
  params: AutoMovieArchetypeUprightPiano.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUprightPiano.Affordance,
  InstrumentDimension
> {
  return declareUprightPiano(params, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: "uprightPiano", options: INSTRUMENT_OPTIONS } },
  });
}

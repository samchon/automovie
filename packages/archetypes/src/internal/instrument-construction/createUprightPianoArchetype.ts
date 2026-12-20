import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { declareUprightPiano } from "../keyboard-mechanisms/declareUprightPiano";
import { INSTRUMENT_OPTIONS } from "./instrumentLimits";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";

/** An upright piano with articulating keys, fallboard and damper pedal. */
export function createUprightPianoArchetype(
  params: AutoMovieArchetypeUprightPiano.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUprightPiano.Affordance,
  AutoMovieArchetypeUprightPiano.Dimension
> {
  return declareUprightPiano(params, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: "uprightPiano", options: INSTRUMENT_OPTIONS } },
  });
}

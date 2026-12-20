import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { declareViolin } from "../stringed-instruments/declareViolin";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";

/** A violin with four bowed-string contacts and a neck grasp. */
export function createViolinArchetype(
  params: AutoMovieArchetypeViolin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeViolin.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  return declareViolin(params, {
    family: "instrument",
    units: INSTRUMENT_BUILD_UNITS,
    seed,
    fixed: params,
    choices: { kind: { value: "violin", options: INSTRUMENT_OPTIONS } },
  });
}

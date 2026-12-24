import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { VIOLIN_BUILD } from "../stringed-instruments/VIOLIN_BUILD";
import { declareViolin } from "../stringed-instruments/declareViolin";
import { waistUnderBout } from "../stringed-instruments/waistUnderBout";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import { VIOLIN_SIZES } from "./VIOLIN_SIZES";

/**
 * A violin with four bowed-string contacts, a neck grasp and pegs that turn, of
 * one of the published sizes or of the sizes its author states.
 */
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
    choices: {
      kind: {
        value: "violin",
        options: {
          ...INSTRUMENT_OPTIONS,
          violin: {
            bands: VIOLIN_SIZES[params.size ?? "4/4"],
            limits: INSTRUMENT_OPTIONS.violin.limits,
          },
        },
      },
    },
    constraints: [
      {
        terms: waistUnderBout({ ...VIOLIN_BUILD, ...params.build }.outline),
        minimum: 0,
        reason: "The waist is narrower than the upper bout.",
      },
      {
        terms: { lowerBout: 1, upperBout: -1 },
        minimum: 0,
        reason: "The lower bout is the widest.",
      },
    ],
  });
}

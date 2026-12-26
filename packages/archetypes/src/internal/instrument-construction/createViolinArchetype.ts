import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { carveInstrument } from "../stringed-instruments/carveInstrument";
import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { VIOLIN_BUILD } from "../stringed-instruments/VIOLIN_BUILD";
import { declareViolin } from "../stringed-instruments/declareViolin";
import { waistUnderBout } from "../stringed-instruments/waistUnderBout";
import { waistUnderLowerBout } from "../stringed-instruments/waistUnderLowerBout";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import type { InstrumentDimension } from "./InstrumentDimension";
import { VIOLIN_SIZES } from "./VIOLIN_SIZES";

/**
 * A violin with four bowed-string contacts, a neck grasp and pegs that turn, of
 * one of the published sizes or of the sizes its author states.
 */
export function createViolinArchetype(
  { detail, ...params }: AutoMovieArchetypeViolin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeViolin.Affordance,
  InstrumentDimension
> {
  const { outline } = { ...VIOLIN_BUILD, ...params.build };
  const model = declareViolin(params, {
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
        terms: waistUnderBout(outline),
        minimum: 0,
        reason: "The waist is narrower than the upper bout.",
      },
      {
        terms: waistUnderLowerBout(outline),
        minimum: 0,
        reason: "The waist is narrower than the lower bout.",
      },
    ],
  });
  return carveInstrument(model, detail);
}

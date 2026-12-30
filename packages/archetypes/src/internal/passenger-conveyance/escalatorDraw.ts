import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { ESCALATOR_BANDS } from "./ESCALATOR_BANDS";
import { ESCALATOR_LAWS } from "./ESCALATOR_LAWS";
import { ESCALATOR_UNITS } from "./ESCALATOR_UNITS";
import { inclinesEscalator } from "./inclinesEscalator";

type Dimension = AutoMovieArchetypeEscalator.Dimension;

/** A rated installation selects its transitions after the compiler binds the rise. */
export function escalatorDraw(
  incline: number,
  speed: AutoMovieArchetypeEscalator.Speed | undefined,
  pitch: number,
  skirtHeight: number,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "escalator",
    units: ESCALATOR_UNITS,
    laws: {
      ...ESCALATOR_LAWS,
      flat: { operator: "*", left: { dimension: "level" }, right: pitch },
    },
    bands: {
      ...(speed === undefined ? {} : { rise: ESCALATOR_BANDS.rise }),
      width: ESCALATOR_BANDS.width,
      handrail: ESCALATOR_BANDS.handrail,
    },
    limits: {
      mass: authoredLimit<Dimension>("kg", "Installed mass"),
      ...(speed === undefined ? {
        rise: authoredLimit<Dimension>("m", "The upper floor lies above the lower one."),
        incline: {
          ...authoredLimit<Dimension>("degrees", "The steps rise from level to less than upright."),
          maximum: 90, open: "both",
        },
        level: countLimit<Dimension>(1, "A level step lies before each comb."),
        flat: authoredLimit<Dimension>("m", "The level steps have a run."),
        upperRadius: authoredLimit<Dimension>("m", "The upper transition is a curve."),
        lowerRadius: authoredLimit<Dimension>("m", "The lower transition is a curve."),
      } : {}),
    },
    constraints: [
      {
        terms: { tangentRise: 1 },
        minimum: 0,
        reason: "The two transitions leave an incline between them.",
      },
      {
        terms: { handrail: 1 },
        minimum: skirtHeight,
        open: "minimum",
        reason: "The handrail runs above the deck beside the steps.",
      },
    ],
    ...(speed === undefined ? {} : {
      choices: {
        incline: { value: String(incline), options: inclinesEscalator(speed) },
      },
    }),
  };
}

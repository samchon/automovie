import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { noted } from "../authored-measures/noted";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { HURDLE_BANDS } from "./HURDLE_BANDS";
import { HURDLE_REFERENCE } from "./HURDLE_REFERENCE";
import { HURDLE_RULE_SOURCE } from "./HURDLE_RULE_SOURCE";
import { HURDLE_UNITS } from "./HURDLE_UNITS";
import { declareHurdle } from "./declareHurdle";

type Dimension = AutoMovieArchetypeHurdle.Dimension;

/** What the hurdle of any race keeps to beside its bands. */
const RULE: Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>> = {
  mass: ruleLimit("kg", 10, null, "World Athletics TR22 hurdle minimum mass"),
  footLength: {
    ...authoredLimit<Dimension>("m", noted(HURDLE_RULE_SOURCE, "a base 0.70 m long at most")),
    maximum: 0.7,
  },
  barHeight: ruleLimit(
    "m",
    0.065,
    0.075,
    noted(HURDLE_RULE_SOURCE, "the top bar 70 mm high, within 5 mm"),
  ),
  barDepth: ruleLimit(
    "m",
    0.01,
    0.025,
    noted(HURDLE_RULE_SOURCE, "the top bar 10 to 25 mm thick"),
  ),
};

/** Declare a track hurdle. */
export function createHurdleArchetype(
  params: AutoMovieArchetypeHurdle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHurdle.Affordance, Dimension> {
  const { kind } = params;
  return declareHurdle(
    withReference<Dimension>(
      {
        family: "hurdle",
        units: HURDLE_UNITS,
        seed,
        fixed: params,
        bands: kind === undefined ? {} : HURDLE_BANDS[kind],
        limits: {
          ...authoredLimits<Dimension>(HURDLE_UNITS, {
            height: "The top bar lies above the track.",
            width: "The uprights stand apart.",
            footLength: "The feet reach toward the runner.",
            postThickness: "Feet and uprights have a thickness.",
            barDepth: "The top bar has a thickness.",
            mass: "Weigh the hurdle.",
          }),
          ...(kind === undefined ? {} : RULE),
        },
        constraints: [
          {
            terms: { height: 1, railHeight: -1 },
            minimum: 0,
            reason: "The cross bar lies lower than the top bar's top.",
          },
          {
            terms: { barDepth: 0.5, barEdge: -1 },
            minimum: 0,
            reason: "The top bar's edges are rounded within its thickness.",
          },
        ],
      },
      HURDLE_REFERENCE,
    ),
    params,
  );
}

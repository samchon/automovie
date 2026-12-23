import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { HURDLE_REFERENCE } from "./HURDLE_REFERENCE";
import { HURDLE_RULE_SOURCE } from "./HURDLE_RULE_SOURCE";
import { HURDLE_UNITS } from "./HURDLE_UNITS";
import { declareHurdle } from "./declareHurdle";

type Dimension = AutoMovieArchetypeHurdle.Dimension;

/** What a race's hurdle keeps to, and an author's own hurdle does not. */
const RULE: Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>> = {
  mass: ruleLimit("kg", 10, null, "World Athletics TR22 hurdle minimum mass"),
  footLength: {
    ...authoredLimit<Dimension>("m", `${HURDLE_RULE_SOURCE}: a base 0.70 m long at most`),
    maximum: 0.7,
  },
  barHeight: ruleLimit("m", 0.065, 0.075, `${HURDLE_RULE_SOURCE}: the top bar 70 mm high, within 5 mm`),
  barDepth: ruleLimit("m", 0.01, 0.025, `${HURDLE_RULE_SOURCE}: the top bar 10 to 25 mm thick`),
};

/** Declare a track hurdle. */
export function createHurdleArchetype(
  params: AutoMovieArchetypeHurdle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHurdle.Affordance, Dimension> {
  const own = params.kind === "specimen";
  return declareHurdle(
    withReference<Dimension>(
      {
        family: "hurdle",
        units: HURDLE_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(HURDLE_UNITS, {
            postThickness: "Feet and uprights have a thickness.",
            ...(own
              ? {
                  height: "The specimen has a height.",
                  width: "The specimen has a width.",
                  footLength: "The specimen's feet have a length.",
                  barDepth: "The specimen's top bar has a thickness.",
                  mass: "Weigh the specimen.",
                }
              : {}),
          }),
          ...(own ? {} : RULE),
        },
        constraints: [
          {
            terms: { height: 1, barHeight: -1, postThickness: -0.5, railHeight: -1 },
            minimum: 0,
            reason: "The cross bar lies under the top bar.",
          },
          {
            terms: { barDepth: 0.5, barEdge: -1 },
            minimum: 0,
            reason: "The top bar's edges are rounded within its thickness.",
          },
        ],
        choices: {
          kind: {
            value: params.kind,
            options: {
              men110: { bands: AutoMovieArchetypeHurdle.BANDS.men110 },
              women100: { bands: AutoMovieArchetypeHurdle.BANDS.women100 },
              men400: { bands: AutoMovieArchetypeHurdle.BANDS.men400 },
              women400: { bands: AutoMovieArchetypeHurdle.BANDS.women400 },
              specimen: {},
            },
          },
        },
      },
      HURDLE_REFERENCE,
    ),
    params,
  );
}

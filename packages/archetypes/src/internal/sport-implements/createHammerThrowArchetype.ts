import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { HAMMER_THROW_BANDS } from "./HAMMER_THROW_BANDS";
import { HAMMER_THROW_REFERENCE } from "./HAMMER_THROW_REFERENCE";
import { HAMMER_THROW_RULE_SOURCE } from "./HAMMER_THROW_RULE_SOURCE";
import { HAMMER_THROW_UNITS } from "./HAMMER_THROW_UNITS";
import { declareHammerThrow } from "./declareHammerThrow";

type Dimension = AutoMovieArchetypeHammerThrow.Dimension;

/** What the rule allows of a category's length and weight. */
const limits = (
  length: number,
  mass: number,
): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> => ({
  length: ruleLimit(
    "m",
    null,
    length,
    `${HAMMER_THROW_RULE_SOURCE}: at most ${length} m from the inside of the handle`,
  ),
  mass: ruleLimit(
    "kg",
    mass,
    null,
    `${HAMMER_THROW_RULE_SOURCE}: at least ${mass} kg for admission`,
  ),
});

/** Declare a throwing hammer, the men's or the women's. */
export function createHammerThrowArchetype(
  params: AutoMovieArchetypeHammerThrow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammerThrow.Affordance,
  Dimension
> {
  return declareHammerThrow(
    withReference<Dimension>(
      {
        family: "hammerThrow",
        units: HAMMER_THROW_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(HAMMER_THROW_UNITS, {
            handleDiameter: "The grip has a thickness.",
            handleWidth: "Two hands lie on the grip.",
          }),
          wireDiameter: ruleLimit(
            "m",
            0.003,
            null,
            `${HAMMER_THROW_RULE_SOURCE}: the wire not less than 3 mm across`,
          ),
        },
        constraints: [
          {
            terms: { length: 1, handleDepth: -1, diameter: -1 },
            minimum: 0,
            reason: "The wire runs from the head to the handle.",
          },
        ],
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: {
                bands: HAMMER_THROW_BANDS.men,
                limits: limits(1.215, 7.26),
              },
              women: {
                bands: HAMMER_THROW_BANDS.women,
                limits: limits(1.195, 4),
              },
            },
          },
        },
      },
      HAMMER_THROW_REFERENCE[params.kind],
    ),
    params,
  );
}

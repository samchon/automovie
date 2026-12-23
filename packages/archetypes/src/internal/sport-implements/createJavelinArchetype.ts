import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { JAVELIN_BANDS } from "./JAVELIN_BANDS";
import { JAVELIN_REFERENCE } from "./JAVELIN_REFERENCE";
import { JAVELIN_RULE_SOURCE } from "./JAVELIN_RULE_SOURCE";
import { JAVELIN_UNITS } from "./JAVELIN_UNITS";
import { declareJavelin } from "./declareJavelin";

type Dimension = AutoMovieArchetypeJavelin.Dimension;

/** What the rule allows of a category's weight, cord and head. */
const limits = (
  mass: number,
  cord: readonly [minimum: number, maximum: number],
): Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> => ({
  mass: ruleLimit(
    "kg",
    mass,
    null,
    `${JAVELIN_RULE_SOURCE}: at least ${mass} kg for admission`,
  ),
  cordWidth: ruleLimit(
    "m",
    cord[0],
    cord[1],
    `${JAVELIN_RULE_SOURCE}: the cord grip ${cord[0]} to ${cord[1]} m wide`,
  ),
  headLength: ruleLimit(
    "m",
    0.25,
    0.33,
    `${JAVELIN_RULE_SOURCE}: the metal head 250 to 330 mm long`,
  ),
  nose: ruleLimit(
    "",
    0,
    0.8,
    `${JAVELIN_RULE_SOURCE}: at most 80% of the thickest diameter 0.15 m from the tip`,
  ),
  front: ruleLimit(
    "",
    0,
    0.9,
    `${JAVELIN_RULE_SOURCE}: at most 90% of it midway from the tip to the centre of gravity`,
  ),
  rear: ruleLimit(
    "",
    0.9,
    1,
    `${JAVELIN_RULE_SOURCE}: at least 90% of it midway from the centre of gravity to the tail`,
  ),
  tail: ruleLimit(
    "",
    0.4,
    1,
    `${JAVELIN_RULE_SOURCE}: at least 40% of it 0.15 m from the tail`,
  ),
  end: ruleLimit(
    "m",
    0.0035,
    null,
    `${JAVELIN_RULE_SOURCE}: the tail's end at least 3.5 mm across`,
  ),
});

/** Declare a competition javelin, the men's or the women's. */
export function createJavelinArchetype(
  params: AutoMovieArchetypeJavelin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJavelin.Affordance,
  Dimension
> {
  return declareJavelin(
    withReference<Dimension>(
      {
        family: "javelin",
        units: JAVELIN_UNITS,
        seed,
        fixed: params,
        constraints: [
          {
            terms: { headEnd: 1, nose: -1 },
            minimum: 0,
            reason: "The head tapers to its tip.",
          },
          {
            terms: { front: 1, headEnd: -1 },
            minimum: 0,
            reason: "The shaft tapers from the grip to the head.",
          },
          {
            terms: { rear: 1, tail: -1 },
            minimum: 0,
            reason: "The shaft tapers from the grip to the tail.",
          },
        ],
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: {
                bands: JAVELIN_BANDS.men,
                limits: limits(0.8, [0.15, 0.16]),
              },
              women: {
                bands: JAVELIN_BANDS.women,
                limits: limits(0.6, [0.14, 0.15]),
              },
            },
          },
        },
      },
      JAVELIN_REFERENCE[params.kind],
    ),
    params,
  );
}

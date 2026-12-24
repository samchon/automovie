import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";
import { HIGH_JUMP_BANDS } from "./HIGH_JUMP_BANDS";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { HIGH_JUMP_REFERENCE } from "./HIGH_JUMP_REFERENCE";
import { HIGH_JUMP_RULES_SOURCE } from "./HIGH_JUMP_RULES_SOURCE";
import { HIGH_JUMP_UNITS } from "./HIGH_JUMP_UNITS";
import { HIGH_JUMP_WA_SOURCE } from "./HIGH_JUMP_WA_SOURCE";
import { declareHighJump } from "./declareHighJump";

type Dimension = AutoMovieArchetypeHighJump.Dimension;
type Limits = Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;

const ABOVE = ruleLimit<Dimension>(
  "m", 0.1, null, `${HIGH_JUMP_WA_SOURCE}, Technical Rule 27.6: the uprights at least 0.10 m above the bar`,
);

/** What the rules bound beside the bands, by kind. */
const RULE: Readonly<Record<AutoMovieArchetypeHighJump.Kind, Limits>> = {
  highJump: {
    above: ABOVE,
    span: ruleLimit("m", 4, 4.04, HIGH_JUMP_RULES_SOURCE),
  },
  poleVault: {
    above: ABOVE,
    pegDiameter: {
      ...authoredLimit<Dimension>("m", `${HIGH_JUMP_WA_SOURCE}, Technical Rule 28.10: pegs 13 mm through at most`),
      maximum: 0.013,
    },
    pegLength: {
      ...authoredLimit<Dimension>("m", `${HIGH_JUMP_WA_SOURCE}, Technical Rule 28.10: pegs 55 mm long at most`),
      maximum: 0.055,
    },
    pegBacking: ruleLimit(
      "m", 0.035, 0.04, `${HIGH_JUMP_WA_SOURCE}, Technical Rule 28.10: backings 35 to 40 mm above the pegs`,
    ),
  },
};

/** The sizes of a kind that a band gives, which an author's own apparatus states. */
const own = (kind: AutoMovieArchetypeHighJump.Kind): Limits => ({
  ...authoredLimits<Dimension>(
    HIGH_JUMP_UNITS,
    Object.fromEntries(
      Object.keys(HIGH_JUMP_BANDS[kind]).map((key) => [
        key,
        `The specimen has a ${key}.`,
      ]),
    ),
  ),
  ...(kind === "poleVault"
    ? { setback: ruleLimit<Dimension>("m", 0, null, "The specimen has a setback.") }
    : {}),
});

/** Declare a high jump's or a pole vault's apparatus. */
export function createHighJumpArchetype(
  params: AutoMovieArchetypeHighJump.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHighJump.Affordance, Dimension> {
  const { kind } = params;
  const specimen = params.sizes === "specimen";
  const { highJump, poleVault } = HIGH_JUMP_BANDS;
  return declareHighJump(
    withReference<Dimension>(
      {
        family: "highJump",
        units: HIGH_JUMP_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(HIGH_JUMP_UNITS, {
            height: "The bar lies above the ground.",
            uprightDiameter: "An upright has a thickness.",
            plateThickness: "The box's plates have a thickness.",
            mass: "Weigh the complete assembly in kilograms.",
          }),
          ...(specimen ? own(kind) : RULE[kind]),
        },
        constraints: [
          {
            terms: { height: 1, diameter: -0.5, baseHeight: -1 },
            minimum: 0,
            reason: "The bar lies above the standards' feet.",
          },
          {
            terms: { length: 0.5, endLength: -1 },
            minimum: 0,
            reason: "The bar's round part lies between its end pieces.",
          },
        ],
        choices: {
          kind: {
            value: kind,
            options: {
              highJump: specimen ? {} : { bands: highJump },
              poleVault: specimen ? {} : { bands: poleVault },
            },
          },
        },
      },
      HIGH_JUMP_REFERENCE[kind],
    ),
    params,
  );
}

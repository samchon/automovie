import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { JUMP_PIT_BANDS } from "./JUMP_PIT_BANDS";
import { JUMP_PIT_REFERENCE } from "./JUMP_PIT_REFERENCE";
import { JUMP_PIT_RULES_SOURCE } from "./JUMP_PIT_RULES_SOURCE";
import { JUMP_PIT_UNITS } from "./JUMP_PIT_UNITS";
import { declareJumpPit } from "./declareJumpPit";

type Dimension = AutoMovieArchetypeJumpPit.Dimension;

const BOARD_DEPTH: IAutoMovieModelLimit<Dimension> = {
  ...authoredLimit<Dimension>("m", `${JUMP_PIT_RULES_SOURCE}: board depth`),
  maximum: 0.1,
};

/** What each event's rule bounds, and an author's own pit does not. */
const LIMITS: Readonly<
  Record<
    AutoMovieArchetypeJumpPit.Kind,
    Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>
  >
> = {
  longJump: {
    boardDepth: BOARD_DEPTH,
    reach: ruleLimit(
      "m",
      10,
      null,
      "World Athletics TR30.4, take-off line to far end of landing area",
    ),
  },
  tripleJump: {
    boardDepth: BOARD_DEPTH,
    gap: ruleLimit(
      "m",
      11,
      null,
      "World Athletics TR31.4, take-off line to near end of landing area",
    ),
    reach: ruleLimit(
      "m",
      21,
      null,
      "World Athletics TR31.3, take-off line to far end of landing area",
    ),
  },
  specimen: authoredLimits<Dimension>(JUMP_PIT_UNITS, {
    boardLength: "The specimen's board has a length.",
    boardWidth: "The specimen's board has a width.",
    boardDepth: "The specimen's board has a depth.",
    gap: "The specimen's sand begins beyond the take-off line.",
    reach: "The specimen's sand has a far end.",
    width: "The specimen's sand has a width.",
  }),
};

/** Declare a horizontal jump's board and pit. */
export function createJumpPitArchetype(
  params: AutoMovieArchetypeJumpPit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeJumpPit.Affordance, Dimension> {
  const kind = params.kind ?? "longJump";
  return declareJumpPit(
    withReference<Dimension>(
      {
        family: "jumpPit",
        units: JUMP_PIT_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(JUMP_PIT_UNITS, {
            sandDepth: "Sand fills the pit to a depth.",
            mass: "Weigh the complete assembly in kilograms.",
          }),
          ...LIMITS[kind],
        },
        constraints: [
          {
            terms: { reach: 1, gap: -1 },
            minimum: 0,
            reason: "The sand ends beyond the place where it begins.",
          },
        ],
        choices: {
          kind: {
            value: kind,
            options: {
              longJump: { bands: JUMP_PIT_BANDS.longJump },
              tripleJump: { bands: JUMP_PIT_BANDS.tripleJump },
              specimen: {},
            },
          },
        },
      },
      JUMP_PIT_REFERENCE[kind],
    ),
    params,
  );
}

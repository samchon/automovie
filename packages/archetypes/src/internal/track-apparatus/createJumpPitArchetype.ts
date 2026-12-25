import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { noted } from "../authored-measures/noted";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { JUMP_PIT_BANDS } from "./JUMP_PIT_BANDS";
import { JUMP_PIT_REFERENCE } from "./JUMP_PIT_REFERENCE";
import { JUMP_PIT_RULES_SOURCE } from "./JUMP_PIT_RULES_SOURCE";
import { JUMP_PIT_UNITS } from "./JUMP_PIT_UNITS";
import { declareJumpPit } from "./declareJumpPit";

type Dimension = AutoMovieArchetypeJumpPit.Dimension;

const BOARD_DEPTH: IAutoMovieModelLimit<Dimension> = {
  ...authoredLimit<Dimension>("m", noted(JUMP_PIT_RULES_SOURCE, "board depth")),
  maximum: 0.1,
};

/** What each event's rule bounds beside its bands. */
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
};

/** Declare a horizontal jump's board and pit. */
export function createJumpPitArchetype(
  params: AutoMovieArchetypeJumpPit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeJumpPit.Affordance, Dimension> {
  const { kind } = params;
  return declareJumpPit(
    withReference<Dimension>(
      {
        family: "jumpPit",
        units: JUMP_PIT_UNITS,
        seed,
        fixed: params,
        bands: kind === undefined ? {} : JUMP_PIT_BANDS[kind],
        limits: {
          ...authoredLimits<Dimension>(JUMP_PIT_UNITS, {
            boardLength: "The board lies across the runway.",
            boardWidth: "The board has a width along the runway.",
            boardDepth: "The board is let into the runway.",
            gap: "The sand begins beyond the take-off line.",
            reach: "The sand has a far end.",
            width: "The sand has a width.",
            sandDepth: "Sand fills the pit to a depth.",
            mass: "Weigh the complete assembly in kilograms.",
          }),
          ...(kind === undefined ? {} : LIMITS[kind]),
        },
        constraints: [
          {
            terms: { reach: 1, gap: -1 },
            minimum: 0,
            reason: "The sand ends beyond the place where it begins.",
          },
        ],
      },
      kind === undefined ? {} : JUMP_PIT_REFERENCE[kind],
    ),
    params,
  );
}

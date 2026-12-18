import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_BANDS } from "./JUMP_ROPE_BANDS";
import { JUMP_ROPE_CABLES } from "./JUMP_ROPE_CABLES";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_SWING_BANDS } from "./JUMP_ROPE_SWING_BANDS";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import type { JumpRopeDrawDimension } from "./JumpRopeDrawDimension";
import { declareJumpRope } from "./declareJumpRope";

/** Draw and compile a skipping rope, straight or opened into a staged loop. */
export function createJumpRopeArchetype(
  params: AutoMovieArchetypeJumpRope.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeJumpRope.Affordance,
  AutoMovieArchetypeJumpRope.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    JumpRopeDrawDimension,
    {
      cable: AutoMovieArchetypeJumpRope.Cable;
      handle: AutoMovieArchetypeJumpRope.Handle;
    }
  >({
    family: "jumpRope",
    units: { ...JUMP_ROPE_UNITS, separation: "m", reach: "m" },
    seed,
    fixed: { ...params, ...params.swing },
    bands: {
      ...JUMP_ROPE_BANDS,
      ...(params.swing === undefined ? {} : JUMP_ROPE_SWING_BANDS),
    },
    choices: {
      cable: {
        value: params.cable,
        options: {
          "10ft": { figures: JUMP_ROPE_CABLES["10ft"] },
          "11ft": { figures: JUMP_ROPE_CABLES["11ft"] },
        },
      },
      handle: {
        value: params.handle,
        options: {
          "SR-1": { figures: JUMP_ROPE_HANDLES["SR-1"] },
          "SR-1S": { figures: JUMP_ROPE_HANDLES["SR-1S"] },
          "SR-1L": { figures: JUMP_ROPE_HANDLES["SR-1L"] },
        },
      },
    },
    constraints: [
      {
        terms: { reach: 1, separation: -0.5 },
        minimum: 0,
        reason: "a loop reaches at least half its width",
      },
      {
        terms: { length: 1, reach: -2, separation: 1 - Math.PI / 2 },
        minimum: 0,
        reason: "the loop is cut from the available cable",
      },
    ],
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareJumpRope(dimensions.value, params),
  );
}

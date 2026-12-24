import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { JUMP_ROPE_BANDS } from "./JUMP_ROPE_BANDS";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import type { JumpRopeHandleDimension } from "./JumpRopeHandleDimension";
import { declareJumpRopeHandle } from "./declareJumpRopeHandle";

/** Declare one skipping rope handle. */
export function createJumpRopeHandleArchetype(
  params: Pick<
    AutoMovieArchetypeJumpRope.IParams,
    "handle" | "handleLength" | "id" | "gripDiameter" | "location" | "mass"
  >,
  seed?: number,
): IAutoMovieModelDeclaration<"grip" | "cordSocket", JumpRopeHandleDimension> {
  const { gripDiameter, handleLength, mass } = params;
  const { bands, limits } = statedOrPublished<JumpRopeHandleDimension>(
    { gripDiameter: JUMP_ROPE_BANDS.gripDiameter },
    JUMP_ROPE_UNITS,
    { gripDiameter },
  );
  return declareJumpRopeHandle({
    family: "jumpRopeHandle",
    units: JUMP_ROPE_UNITS,
    seed,
    fixed: { gripDiameter, handleLength, mass },
    limits: {
      ...limits,
      mass: authoredLimit("kg", "One weighed handle."),
      ...(handleLength === undefined ? {} : { handleLength: authoredLimit<JumpRopeHandleDimension>("m", "A handle has a length.") }),
    },
    bands,
    choices: handleLength !== undefined ? {} : {
      handle: {
        value: params.handle,
        options: {
          "SR-1": { figures: JUMP_ROPE_HANDLES["SR-1"] },
          "SR-1S": { figures: JUMP_ROPE_HANDLES["SR-1S"] },
          "SR-1L": { figures: JUMP_ROPE_HANDLES["SR-1L"] },
        },
      },
    },
  }, params);
}

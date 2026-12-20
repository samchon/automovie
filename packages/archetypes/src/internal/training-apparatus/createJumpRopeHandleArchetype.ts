import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_BANDS } from "./JUMP_ROPE_BANDS";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import type { JumpRopeHandleDimension } from "./JumpRopeHandleDimension";
import { declareJumpRopeHandle } from "./declareJumpRopeHandle";

/** Declare one skipping rope handle. */
export function createJumpRopeHandleArchetype(
  params: Pick<
    AutoMovieArchetypeJumpRope.IParams,
    "handle" | "id" | "gripDiameter" | "location" | "mass"
  >,
  seed?: number,
): IAutoMovieModelDeclaration<"grip" | "cordSocket", JumpRopeHandleDimension> {
  return declareJumpRopeHandle({
    family: "jumpRopeHandle",
    units: JUMP_ROPE_UNITS,
    seed,
    fixed: { gripDiameter: params.gripDiameter, mass: params.mass },
    limits: { mass: { unit: "kg", required: true, minimum: 0, maximum: null, open: "minimum", source: "One weighed handle." } },
    bands: { gripDiameter: JUMP_ROPE_BANDS.gripDiameter },
    choices: {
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

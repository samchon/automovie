import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_BANDS } from "./JUMP_ROPE_BANDS";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import type { JumpRopeHandleDimension } from "./JumpRopeHandleDimension";
import { declareJumpRopeHandle } from "./declareJumpRopeHandle";

/** Draw and compile one skipping rope handle. */
export function createJumpRopeHandleArchetype(
  params: Pick<
    AutoMovieArchetypeJumpRope.IParams,
    "handle" | "id" | "gripDiameter"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<"grip" | "cordSocket", JumpRopeHandleDimension> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    JumpRopeHandleDimension,
    { handle: AutoMovieArchetypeJumpRope.Handle }
  >({
    family: "jumpRopeHandle",
    units: JUMP_ROPE_UNITS,
    seed,
    fixed: params,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareJumpRopeHandle(dimensions.value, params.id),
  );
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { JUMP_ROPE_HANDLES } from "./JUMP_ROPE_HANDLES";
import { JUMP_ROPE_REFERENCE } from "./JUMP_ROPE_REFERENCE";
import { JUMP_ROPE_UNITS } from "./JUMP_ROPE_UNITS";
import type { JumpRopeHandleDimension } from "./JumpRopeHandleDimension";
import { declareJumpRopeHandle } from "./declareJumpRopeHandle";

/** Declare one skipping rope handle. */
export function createJumpRopeHandleArchetype(
  params: Pick<
    AutoMovieArchetypeJumpRope.IParams,
    "handle" | "handleLength" | "id" | "gripDiameter" | "location" | "mass" | "colors"
  >,
  seed?: number,
): IAutoMovieModelDeclaration<"grip" | "cordMount", JumpRopeHandleDimension> {
  const { gripDiameter, handleLength, mass } = params;
  return declareJumpRopeHandle(
    withReference<JumpRopeHandleDimension>(
      {
        family: "jumpRopeHandle",
        units: JUMP_ROPE_UNITS,
        seed,
        fixed: { gripDiameter, handleLength, mass },
        limits: authoredLimits<JumpRopeHandleDimension>(JUMP_ROPE_UNITS, {
          mass: "The handle has a weight.",
          gripDiameter: "A hand closes round the handle.",
        }),
        choices: {
          handle: modelChoice<JumpRopeHandleDimension>(
            params.handle,
            JUMP_ROPE_HANDLES,
            JUMP_ROPE_UNITS,
            {
              handleLength: "A handle has a length.",
            },
          ),
        },
      },
      { gripDiameter: JUMP_ROPE_REFERENCE.gripDiameter },
    ),
    params,
  );
}

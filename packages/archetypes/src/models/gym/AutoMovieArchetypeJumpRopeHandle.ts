import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import type { JumpRopeHandleDimension } from "../../internal/training-apparatus/JumpRopeHandleDimension";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createJumpRopeHandleArchetype } from "../../internal/training-apparatus/createJumpRopeHandleArchetype";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";

/** One handle of a jump rope, where it lies apart from its cord. */
export namespace AutoMovieArchetypeJumpRopeHandle {
  /**
   * Build one skipping-rope handle in its mounting frame.
   *
   * The grip is centred at the origin and the barrel runs along local Z. The
   * `cordMount` lies at the positive Z tip with its frame's +Y pointing out of
   * the end. Pass `dimensions.handleLength` in metres to the rope-skip sampler
   * when posing two matching handles.
   *
   * Use `detail: "high"` for a grooved grip with rounded ends.
   *
   * @param params The handle's name or a `specimen`'s length in metres, an optional grip
   *   diameter in metres, the individual handle mass in kilograms, location and
   *   scene id.
   * @param seed Draws the handle when params give no name.
   * @returns A handle declaration with its own measured mass.
   */
  export function create(
    params: Pick<
      AutoMovieArchetypeJumpRope.IParams,
      "handle" | "handleLength" | "id" | "gripDiameter" | "location" | "mass" | "colors" | "detail"
    >,
    seed?: number,
  ): IAutoMovieModelDeclaration<"grip" | "cordMount", JumpRopeHandleDimension> {
    const { detail, ...handle } = params;
    return dressModel(
      createJumpRopeHandleArchetype(handle, seed),
      detail,
      TRAINING_DRESSES.jumpRopeHandle,
    );
  }

  /** Reference handle mass in kilograms. */
  export const REFERENCE = { mass: 0.05 } as const;
}

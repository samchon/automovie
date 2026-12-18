import type {
  IAutoMovieArchetypeError,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";

/**
 * A stated frame without its scale, which must be one.
 *
 * @param archetype The thing the refusal names.
 * @param axis Where the author states the frame.
 */
export function declareRigidFrame(
  archetype: string,
  axis: string,
  { translation, rotation, scale }: IAutoMovieTransform,
): IAutoMovieResult<
  IAutoMovieRigidTransform,
  IAutoMovieArchetypeError,
  null
> {
  return scale.x === 1 && scale.y === 1 && scale.z === 1
    ? { success: true, value: { position: translation, rotation } }
    : refuseArchetypeOperation({
        kind: "parameter",
        archetype,
        axis,
        value: scale,
        reason: "the frame is scaled",
        fix: "State a frame whose scale is 1 on every axis.",
      });
}

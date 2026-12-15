import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";
import { rigidQuadrupedRigDelta } from "./rigidQuadrupedRigDelta";

/**
 * Move one part/contact frame by its explicit carrier.
 * @param frame Original rigid frame in source-model metres.
 * @param bone The explicitly declared carrier; undefined is refused.
 * @param deltas The complete admitted carrier maps, each at its bone's
 * place in AutoMovieArchetypeQuadrupedSkeleton.BONES.
 * @param id Source part/contact identity retained in a refusal.
 * @returns A new current rigid frame without retaining or changing its input.
 * @throws {RangeError} For missing carriers or invalid/unrepresentable
 * frames.
 */
export function moveQuadrupedRigDelta(
  frame: IAutoMovieTransform,
  bone: AutoMovieArchetypeQuadrupedBody.Bone | undefined,
  deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[],
  id: string,
): IAutoMovieTransform {
  rigidQuadrupedRigDelta(frame, id);
  const delta: AutoMovieArchetypeFrame.IMotion | undefined =
    bone === undefined ? undefined : deltas[QUADRUPED_SKELETON_INDEX[bone]];
  if (delta === undefined)
    throw new RangeError(`Missing quadruped carrier for ${id}`);
  if (
    delta.rotation.x === 0 &&
    delta.rotation.y === 0 &&
    delta.rotation.z === 0 &&
    delta.rotation.w === 1
  ) {
    if (
      delta.translation.x === 0 &&
      delta.translation.y === 0 &&
      delta.translation.z === 0
    ) {
      return {
        translation: { ...frame.translation },
        rotation: { ...frame.rotation },
        scale: { ...frame.scale },
      };
    }
    const current: IAutoMovieTransform = {
      translation: {
        x: frame.translation.x + delta.translation.x,
        y: frame.translation.y + delta.translation.y,
        z: frame.translation.z + delta.translation.z,
      },
      rotation: { ...frame.rotation },
      scale: { ...frame.scale },
    };
    rigidQuadrupedRigDelta(current, id);
    return current;
  }
  const current: IAutoMovieTransform = AutoMovieArchetypeFrame.move(
    delta,
    frame,
  );
  rigidQuadrupedRigDelta(current, id);
  return current;
}

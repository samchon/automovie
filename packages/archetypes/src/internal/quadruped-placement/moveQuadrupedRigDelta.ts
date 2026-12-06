import type { IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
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
    bone === undefined
      ? undefined
      : deltas[QUADRUPED_SKELETON_INDEX[bone]];
  if (delta === undefined)
    throw new RangeError(`Missing quadruped carrier for ${id}`);
  const current: IAutoMovieTransform = AutoMovieArchetypeFrame.move(
    delta,
    frame,
  );
  rigidQuadrupedRigDelta(current, id);
  return current;
}

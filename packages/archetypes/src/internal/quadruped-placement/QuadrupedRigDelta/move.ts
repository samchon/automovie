import type { IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../../animals/AutoMovieArchetypeQuadrupedSkeleton";

import { rigid } from "./rigid";

/**
 * Move one part/contact frame by its explicit carrier.
 * Parameter frame: Original rigid frame in source-model metres.
 * Parameter bone: The explicitly declared carrier; undefined is refused.
 * Parameter deltas: The complete admitted carrier maps, each at its bone's
 * place in AutoMovieArchetypeQuadrupedSkeleton.BONES.
 * Parameter id: Source part/contact identity retained in a refusal.
 * Returns: A new current rigid frame without retaining or changing its input.
 * For missing carriers or invalid/unrepresentable
 * frames.
 */
export function move(
  frame: IAutoMovieTransform,
  bone: AutoMovieArchetypeQuadrupedBody.Bone | undefined,
  deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[],
  id: string,
): IAutoMovieTransform {
  rigid(frame, id);
  const delta: AutoMovieArchetypeFrame.IMotion | undefined =
    bone === undefined
      ? undefined
      : deltas[AutoMovieArchetypeQuadrupedSkeleton.INDEX[bone]];
  if (delta === undefined)
    throw new RangeError(`Missing quadruped carrier for ${id}`);
  const current: IAutoMovieTransform = AutoMovieArchetypeFrame.move(
    delta,
    frame,
  );
  rigid(current, id);
  return current;
}

import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { betweenQuadrupedRigDelta } from "./betweenQuadrupedRigDelta";
import { moveQuadrupedRigDelta } from "./moveQuadrupedRigDelta";

import { copyApplyQuadrupedCarrierPose } from "./copyApplyQuadrupedCarrierPose";

/**
 * Move parts and contact frames through their carriers' rigid deltas from the
 * rest frames to the posed frames.
 * Parameter animal: The model whose parts and contacts move; never changed.
 * Parameter rest: Each bone's rest frame, at its place in
 * AutoMovieArchetypeQuadrupedSkeleton.BONES.
 * Parameter posed: Each bone's posed frame, placed alike.
 * Parameter parts: The carrier bone of each part, at the part's place; a bone
 * part has none and carries itself.
 * Parameter contacts: The carrier bone of each contact, at its place.
 * Returns: A fresh model with the moved parts and contact frames.
 */
export function emitApplyQuadrupedCarrierPose<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  rest: readonly (IAutoMovieTransform | undefined)[],
  posed: readonly (IAutoMovieTransform | undefined)[],
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): AutoMovieArchetype<Id, D> {
  const deltas: readonly (AutoMovieArchetypeFrame.IMotion | undefined)[] =
    betweenQuadrupedRigDelta(rest, posed);
  const moved: IAutoMovieModelPart[] = animal.parts.map(
    (part: IAutoMovieModelPart, place: number): IAutoMovieModelPart => {
      // A bone part carries itself.
      const bone: AutoMovieArchetypeQuadrupedBody.Bone | undefined =
        parts[place] ?? (part.id as AutoMovieArchetypeQuadrupedBody.Bone);
      const frame: IAutoMovieTransform =
        part.transform ??
        AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 });
      return {
        ...copyApplyQuadrupedCarrierPose(part),
        transform: moveQuadrupedRigDelta(frame, bone, deltas, part.id),
      };
    },
  );
  const frames: IAutoMovieTransform[] = animal.affordances.map(
    (contact: IAutoMovieAffordance, place: number): IAutoMovieTransform =>
      moveQuadrupedRigDelta(
        contact.frame,
        contacts[place],
        deltas,
        contact.id,
      ),
  );
  return animal.reposed(moved, frames);
}

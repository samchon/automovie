import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";

import type { IQuadrupedWorldPoseLink } from "./IQuadrupedWorldPoseLink";
import type { IQuadrupedWorldPosePose } from "./IQuadrupedWorldPosePose";

/**
 * Model-space bone frames of a world pose under a placement, parents first.
 * Parameter links: The bones in parent-first order with their attachments.
 * Parameter pose: The world pose.
 * Parameter placement: The placement whose model space the frames are in.
 * Returns: Every bone's model-space joint frame, at its place in
 * AutoMovieArchetypeQuadrupedSkeleton.BONES.
 */
export function framesQuadrupedWorldPose(
  links: readonly IQuadrupedWorldPoseLink[],
  pose: IQuadrupedWorldPosePose,
  placement: IAutoMovieTransform,
): IAutoMovieTransform[] {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    placement.rotation,
  );
  const result: IAutoMovieTransform[] = [];
  for (const link of links) {
    if (link.parent === null) {
      result[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.bone]] = {
        translation: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(
            pose.root.translation,
            placement.translation,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          inverse,
          pose.root.rotation,
        ),
        scale: { ...pose.root.scale },
      };
      continue;
    }
    const parent: IAutoMovieTransform = result[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.parent]]!;
    result[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.bone]] = {
      translation: AutoMovieEngineVector3.add(
        parent.translation,
        AutoMovieEngineQuaternion.rotateVector(
          parent.rotation,
          link.attachment,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        parent.rotation,
        pose.local[AutoMovieArchetypeQuadrupedSkeleton.INDEX[link.bone]]!,
      ),
      scale: { ...AutoMovieArchetypeFrame.UNIT },
    };
  }
  return result;
}

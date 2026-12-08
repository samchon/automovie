import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { QUADRUPED_SKELETON_INDEX } from "../quadruped-anatomy/QUADRUPED_SKELETON_INDEX";
import type { IQuadrupedWorldPoseLink } from "./IQuadrupedWorldPoseLink";
import type { IQuadrupedWorldPosePose } from "./IQuadrupedWorldPosePose";

/**
 * Model-space bone frames of a world pose under a placement, parents first.
 * @param links The bones in parent-first order with their attachments.
 * @param pose The world pose.
 * @param placement The placement whose model space the frames are in.
 * @returns Every bone's model-space joint frame, at its place in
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
      result[QUADRUPED_SKELETON_INDEX[link.bone]] = {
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
    const parent: IAutoMovieTransform = result[QUADRUPED_SKELETON_INDEX[link.parent]]!;
    result[QUADRUPED_SKELETON_INDEX[link.bone]] = {
      translation: AutoMovieEngineVector3.add(
        parent.translation,
        AutoMovieEngineQuaternion.rotateVector(
          parent.rotation,
          link.attachment,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        parent.rotation,
        pose.local[QUADRUPED_SKELETON_INDEX[link.bone]]!,
      ),
      scale: { ...AutoMovieArchetypeFrame.UNIT },
    };
  }
  return result;
}

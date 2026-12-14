import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/** Move the contact's position and orientation while carrying forward its authored scale. */
export function applyRigidContactMotionRigidContactFrames(
  motion: AutoMovieArchetypeFrame.IMotion,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  return {
    translation: AutoMovieCoreVector3.add(
      AutoMovieCoreQuaternion.rotateVector(
        motion.rotation,
        frame.translation,
      ),
      motion.translation,
    ),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(motion.rotation, frame.rotation),
    ),
    scale: { ...frame.scale },
  };
}

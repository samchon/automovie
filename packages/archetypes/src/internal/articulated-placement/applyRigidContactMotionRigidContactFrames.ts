import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/** Move the contact's position and orientation while carrying forward its authored scale. */
export function applyRigidContactMotionRigidContactFrames(
  motion: AutoMovieArchetypeFrame.IMotion,
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  return {
    translation: AutoMovieEngineVector3.add(
      AutoMovieEngineQuaternion.rotateVector(
        motion.rotation,
        frame.translation,
      ),
      motion.translation,
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(motion.rotation, frame.rotation),
    ),
    scale: { ...frame.scale },
  };
}

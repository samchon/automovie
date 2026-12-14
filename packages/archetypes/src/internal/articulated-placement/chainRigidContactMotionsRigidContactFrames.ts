import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Apply the earlier motion before the later one, rotating the earlier translation by the later motion.
 */
export function chainRigidContactMotionsRigidContactFrames(after: AutoMovieArchetypeFrame.IMotion, before: AutoMovieArchetypeFrame.IMotion): AutoMovieArchetypeFrame.IMotion {
  return {
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(after.rotation, before.rotation),
    ),
    translation: AutoMovieCoreVector3.add(
      AutoMovieCoreQuaternion.rotateVector(
        after.rotation,
        before.translation,
      ),
      after.translation,
    ),
  };
}

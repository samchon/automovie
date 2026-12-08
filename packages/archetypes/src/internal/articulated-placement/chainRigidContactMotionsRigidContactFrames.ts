import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Apply the earlier motion before the later one, rotating the earlier translation by the later motion.
 */
export function chainRigidContactMotionsRigidContactFrames(after: AutoMovieArchetypeFrame.IMotion, before: AutoMovieArchetypeFrame.IMotion): AutoMovieArchetypeFrame.IMotion {
  return {
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(after.rotation, before.rotation),
    ),
    translation: AutoMovieEngineVector3.add(
      AutoMovieEngineQuaternion.rotateVector(
        after.rotation,
        before.translation,
      ),
      after.translation,
    ),
  };
}

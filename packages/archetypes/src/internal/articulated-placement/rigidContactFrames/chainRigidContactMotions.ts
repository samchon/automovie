import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

export function chainRigidContactMotions(after: AutoMovieArchetypeFrame.IMotion, before: AutoMovieArchetypeFrame.IMotion): AutoMovieArchetypeFrame.IMotion {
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

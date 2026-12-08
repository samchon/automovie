import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * Prepare a turn about a world line and compensate its translation to keep the pivot fixed at every angle.
 */
export function prepareContactLineTurnRigidContactFrames(
  through: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): (degrees: number) => AutoMovieArchetypeFrame.IMotion {
  const pivot: IAutoMovieVector3 = { ...through };
  const rotate = AutoMovieEngineQuaternion.prepareAxisAngle(direction);
  return (degrees): AutoMovieArchetypeFrame.IMotion => {
    const rotation: IAutoMovieQuaternion = rotate(degrees);
    return {
      rotation,
      translation: AutoMovieEngineVector3.subtract(
        pivot,
        AutoMovieEngineQuaternion.rotateVector(rotation, pivot),
      ),
    };
  };
}

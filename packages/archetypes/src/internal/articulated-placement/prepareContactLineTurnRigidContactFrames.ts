import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
  const rotate = AutoMovieCoreQuaternion.prepareAxisAngle(direction);
  return (degrees): AutoMovieArchetypeFrame.IMotion => {
    const rotation: IAutoMovieQuaternion = rotate(degrees);
    return {
      rotation,
      translation: AutoMovieCoreVector3.subtract(
        pivot,
        AutoMovieCoreQuaternion.rotateVector(rotation, pivot),
      ),
    };
  };
}

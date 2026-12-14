import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * The inverse of a unit-scale frame.
 */
export function invertCostumeArmour(frame: IAutoMovieTransform): IAutoMovieTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    frame.rotation,
  );
  return {
    translation: AutoMovieCoreQuaternion.rotateVector(
      rotation,
      AutoMovieCoreVector3.scale(frame.translation, -1),
    ),
    rotation,
    scale: { ...AutoMovieArchetypeFrame.UNIT },
  };
}

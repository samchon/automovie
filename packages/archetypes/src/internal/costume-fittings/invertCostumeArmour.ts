import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * The inverse of a unit-scale frame.
 */
export function invertCostumeArmour(frame: IAutoMovieTransform): IAutoMovieTransform {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  return {
    translation: AutoMovieEngineQuaternion.rotateVector(
      rotation,
      AutoMovieEngineVector3.scale(frame.translation, -1),
    ),
    rotation,
    scale: { ...AutoMovieArchetypeFrame.UNIT },
  };
}

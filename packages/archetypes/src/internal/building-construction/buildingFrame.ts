import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Rigid unit-scale frame at an explicit origin.
 */
export function buildingFrame(
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity(),
): IAutoMovieTransform {
  return {
    translation,
    rotation,
    scale: AutoMovieEngineVector3.create(1, 1, 1),
  };
}

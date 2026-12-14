import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
  rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity(),
): IAutoMovieTransform {
  return {
    translation,
    rotation,
    scale: AutoMovieCoreVector3.create(1, 1, 1),
  };
}

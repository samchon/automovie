import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILocal } from "./ILocal";

/**
 * Prepare the places of a bone's own frame.
 */
export function prepareLocal(bone: IAutoMovieResolvedBone): ILocal {
  const unturn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    bone.worldRotation,
  );
  return {
    unturn,
    local: (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreQuaternion.rotateVector(
        unturn,
        AutoMovieCoreVector3.subtract(point, bone.worldPosition),
      ),
  };
}

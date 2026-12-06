import type {
  IAutoMovieResolvedBone,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { ILocal } from "./ILocal";

/**
 * Prepare the places of a bone's own frame.
 */
export function prepareLocal(bone: IAutoMovieResolvedBone): ILocal {
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    bone.worldRotation,
  );
  return {
    unturn,
    local: (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        unturn,
        AutoMovieEngineVector3.subtract(point, bone.worldPosition),
      ),
  };
}

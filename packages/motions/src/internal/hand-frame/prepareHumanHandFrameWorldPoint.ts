import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Bind a hand-local point for repeated world-space reads. */
function prepareWorldPoint(
  point: IAutoMovieVector3,
): (
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  return (
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      position,
      AutoMovieCoreQuaternion.rotateVector(rotation, point),
    );
}

export { prepareWorldPoint as prepareHumanHandFrameWorldPoint };

import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineQuaternion.rotateVector(rotation, point),
    );
}

export { prepareWorldPoint as prepareHumanHandFrameWorldPoint };

import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A bone frame sits at its upper joint and its bar runs along local +Y.
 */
export function endpointPrepareQuadrupedPose(
  frame: IAutoMovieTransform,
  length: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: length,
      z: 0,
    }),
  );
}

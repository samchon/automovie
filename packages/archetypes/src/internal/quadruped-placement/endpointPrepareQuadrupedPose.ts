import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
  return AutoMovieCoreVector3.add(
    frame.translation,
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: length,
      z: 0,
    }),
  );
}

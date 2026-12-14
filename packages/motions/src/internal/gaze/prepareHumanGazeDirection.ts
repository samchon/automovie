import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGazeBones } from "./prepareHumanGazeBones";

/**
 * The direction of a world point from the eyes' midpoint, as yaw and pitch
 * about the posture's hips frame.
 * Parameter body: The body.
 * Returns: The reader, from the posture, without gaze, and the world point, of
 * the yaw (positive left) and the pitch (positive down), degrees.
 */
export function prepareHumanGazeDirection(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
) => IAutoMovieMotionHumanGaze.IDirectionResult {
  const bonesOf: ReturnType<typeof prepareHumanGazeBones> =
    prepareHumanGazeBones(body, "direction");
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
  ): IAutoMovieMotionHumanGaze.IDirectionResult => {
    const bones: IAutoMovieResolvedBones = bonesOf(posture);
    const eyes: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.add(
        bones[AutoMovieCoreBoneIndex.leftEye]!.worldPosition,
        bones[AutoMovieCoreBoneIndex.rightEye]!.worldPosition,
      ),
      0.5,
    );
    const hips: IAutoMovieQuaternion =
      bones[AutoMovieCoreBoneIndex.hips]!.worldRotation;
    const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(hips),
      AutoMovieCoreVector3.subtract(point, eyes),
    );
    return {
      yaw: (Math.atan2(local.x, local.z) * 180) / Math.PI,
      pitch: (Math.atan2(-local.y, Math.hypot(local.x, local.z)) * 180) / Math.PI,
    };
  };
}

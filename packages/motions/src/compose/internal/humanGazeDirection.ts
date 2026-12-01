import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { readHumanGazeBones } from "./readHumanGazeBones";

/*
 * The direction of a world point from the eyes' midpoint, as yaw and pitch
 * about the posture's hips frame.
 * Parameter body: The body.
 * Parameter posture: The posture, without gaze.
 * Parameter point: The world point.
 * Returns: Yaw (positive left) and pitch (positive down), degrees.
 */
export function humanGazeDirection(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
): IAutoMovieMotionHumanGaze.IDirectionResult {
  const bones: IAutoMovieResolvedBones = readHumanGazeBones(
    body,
    posture,
    "direction",
    undefined,
  );
  const eyes: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      bones[AutoMovieEngineBoneIndex.leftEye]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightEye]!.worldPosition,
    ),
    0.5,
  );
  const hips: IAutoMovieQuaternion =
    bones[AutoMovieEngineBoneIndex.hips]!.worldRotation;
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(hips),
    AutoMovieEngineVector3.subtract(point, eyes),
  );
  return {
    yaw: (Math.atan2(local.x, local.z) * 180) / Math.PI,
    pitch: (Math.atan2(-local.y, Math.hypot(local.x, local.z)) * 180) / Math.PI,
  };
}

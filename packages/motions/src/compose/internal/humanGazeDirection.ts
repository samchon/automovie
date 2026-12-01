import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { readHumanGazeBones } from "./readHumanGazeBones";

/*
 * The direction of a world point from the eyes' midpoint, as yaw and pitch
 * about the posture's hips frame.
 * Parameter body: The body.
 * Parameter posture: The posture, without gaze.
 * Parameter point: The world point.
 * Parameter resolution: Optional exact FK reader or lazy supplier borrowed from
 * this synchronous evaluation.
 * Returns: Yaw (positive left) and pitch (positive down), degrees.
 */
export function humanGazeDirection(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  resolution?: IAutoMoviePoseResolution.ISource,
): IAutoMovieMotionHumanGaze.IDirectionResult {
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    readHumanGazeBones(body, posture, "direction", undefined, resolution);
  const eyes: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      bones.get("leftEye")!.worldPosition,
      bones.get("rightEye")!.worldPosition,
    ),
    0.5,
  );
  const hips: IAutoMovieQuaternion = bones.get("hips")!.worldRotation;
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(hips),
    AutoMovieEngineVector3.subtract(point, eyes),
  );
  return {
    yaw: (Math.atan2(local.x, local.z) * 180) / Math.PI,
    pitch:
      (Math.atan2(-local.y, Math.hypot(local.x, local.z)) * 180) / Math.PI,
  };
}

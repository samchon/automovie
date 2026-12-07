import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Aim spheres by their centres while keeping their prop origin in the launch record. */
export function launchAimPoint(
  frame: IAutoMovieRigidTransform,
  sphere: IAutoMovieMotionPropLaunch.ISphere | undefined,
  kind: IAutoMovieMotionHumanCustody.IAim<string>["type"],
): IAutoMovieVector3 {
  return sphere !== undefined &&
    (kind === "target" || kind === "angle" || kind === "speed")
    ? AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
      )
    : frame.position;
}

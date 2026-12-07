import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  humanPostureHeading,
} from "../../../body-kinematics/humanPostureHeading";
import {
  prepareHipJoints,
} from "../../../rider-placement/equestrian/prepareHipJoints";

/**
 * Prepare the middle of a posture's hip joints, world metres.
 */
export function prepareHipsOf(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const hipJoints = prepareHipJoints(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const joints = hipJoints(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    return AutoMovieEngineVector3.prepareLerp(joints.left, joints.right)(0.5);
  };
}

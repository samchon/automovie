import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLieDown,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareStandStance } from "../../internal/foot-support/prepareStandStance";

export function standQuietKey(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanLieDown.IPose {
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)(
    prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, body.relaxed),
  ).pose;
  const joints: IAutoMovieMotionHumanJoints.Angles = {};
  for (let i: number = 0; i < pose.joints.length; ++i) {
    const joint: IAutoMovieJointPose = pose.joints[i]!;
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  }
  return { pitch: 0, roll: 0, joints };
}

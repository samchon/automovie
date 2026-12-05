import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";

import type { IShape as ISkydivePosesShape } from "./IShape";

/**
 * A symmetric pose with gripping hands.
 */
export function pose(
  pitch: number,
  roll: number,
  a: ISkydivePosesShape,
): IAutoMovieMotionHumanLieDown.IPose {
  const joints: IAutoMovieMotionHumanLieDown.IPose["joints"] = {
    ...HumanHandShape("left", "fist"),
    ...HumanHandShape("right", "fist"),
  };
  joints.leftUpperLeg = [...a.leg];
  joints.leftLowerLeg = [a.knee, 0, 0];
  joints.leftUpperArm = [...a.arm];
  joints.leftLowerArm = [a.elbow, 0, 0];
  joints.rightUpperLeg = [...a.leg];
  joints.rightLowerLeg = [a.knee, 0, 0];
  joints.rightUpperArm = [...a.arm];
  joints.rightLowerArm = [a.elbow, 0, 0];
  joints.neck = [a.neck, 0, 0];
  return { pitch, roll, joints };
}

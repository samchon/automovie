import type {
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import {
  HumanHandShape,
} from "../../../hand-kinematics/presets/HumanHandShape";
import type { IKeyedAngles } from "./IKeyedAngles";

/**
 * A floor posture from its tilt and symmetric limb angles.
 */
export function keyed(
  pitch: number,
  a: IKeyedAngles,
): IAutoMovieMotionHumanLieDown.IPose {
  // The hands at rest; every arm angle is the key's own below.
  const joints: IAutoMovieMotionHumanJoints.Angles = {
    ...HumanHandShape("left", "relaxed"),
    ...HumanHandShape("right", "relaxed"),
    leftUpperLeg: [a.hip, 8, 0],
    leftLowerLeg: [a.knee, 0, 0],
    leftFoot: [a.ankle, 0, 0],
    leftUpperArm: [a.shoulder, 10, 0],
    leftLowerArm: [10, 0, 0],
    rightUpperLeg: [a.hip, 8, 0],
    rightLowerLeg: [a.knee, 0, 0],
    rightFoot: [a.ankle, 0, 0],
    rightUpperArm: [a.shoulder, 10, 0],
    rightLowerArm: [10, 0, 0],
  };
  return { pitch, roll: 0, joints };
}

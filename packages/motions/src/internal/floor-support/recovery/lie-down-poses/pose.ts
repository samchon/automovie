import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import {
  HumanHandShape,
} from "../../../hand-kinematics/presets/HumanHandShape";
import type { IShape } from "./IShape";
import { STACKED } from "./STACKED";

/**
 * A floor posture from its whole-body tilt and symmetric limb angles. Lying
 * on a side, no limb spreads away from the trunk into the floor: the arms and
 * both flexed legs remain parallel at the separation of the hips.
 */
export function pose(
  pitch: number,
  roll: number,
  a: IShape,
  down?: AutoMovieHumanSide,
): IAutoMovieMotionHumanLieDown.IPose {
  // The hands at rest; every arm angle is the posture's own below.
  const hip: number = down === undefined ? 5 : 0;
  const stacked: number = down === undefined ? 5 : -STACKED;
  const ankle: number = a.ankle ?? 0;
  const arm: number = down === undefined ? 10 : 0;
  const joints: IAutoMovieMotionHumanJoints.Angles = {
    ...HumanHandShape("left", "relaxed"),
    ...HumanHandShape("right", "relaxed"),
    leftUpperLeg: [a.hip, down === "left" ? hip : stacked, 0],
    leftLowerLeg: [a.knee, 0, 0],
    leftFoot: [ankle, 0, 0],
    leftUpperArm: [a.shoulder, arm, 0],
    leftLowerArm: [a.elbow, 0, 0],
    rightUpperLeg: [a.hip, down === "right" ? hip : stacked, 0],
    rightLowerLeg: [a.knee, 0, 0],
    rightFoot: [ankle, 0, 0],
    rightUpperArm: [a.shoulder, arm, 0],
    rightLowerArm: [a.elbow, 0, 0],
    neck: [a.neck ?? 0, 0, 0],
  };
  return { pitch, roll, joints };
}

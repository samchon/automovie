import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";

/** The straight-arm front support: the body in one line on palms and toes. */
const PLANK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 68,
  roll: 0,
  joints: {
    ...HumanHandShape("left", "flat"),
    ...HumanHandShape("right", "flat"),
    leftUpperArm: [68, 5, 0],
    rightUpperArm: [68, 5, 0],
    leftLowerArm: [5, 0, 0],
    rightLowerArm: [5, 0, 0],
    leftHand: [-90, 0, 0],
    rightHand: [-90, 0, 0],
    leftUpperLeg: [0, 0, 0],
    rightUpperLeg: [0, 0, 0],
    leftLowerLeg: [0, 0, 0],
    rightLowerLeg: [0, 0, 0],
    leftFoot: [0, 0, 0],
    rightFoot: [0, 0, 0],
    leftToes: [70, 0, 0],
    rightToes: [70, 0, 0],
  },
};

/**
 * The floor postures of the mat exercises (provisional angles).
 *
 * `plank` is the straight-arm front support, `bottom` the push-up's lowered
 * key with the elbows near a right angle and the chest near the floor, and
 * `crouch` the deep squat with the palms reaching the floor ahead, the get-up
 * route's own squat.
 */
export const MAT_POSES: Readonly<
  Record<"plank" | "bottom" | "crouch" | "stood", IAutoMovieMotionHumanLieDown.IPose>
> = {
  plank: PLANK,
  bottom: {
    pitch: 82,
    roll: 0,
    joints: {
      ...PLANK.joints,
      leftUpperArm: [25, 30, 0],
      rightUpperArm: [25, 30, 0],
      leftLowerArm: [85, 0, 0],
      rightLowerArm: [85, 0, 0],
    },
  },
  crouch: GET_UP_POSES.squat,
  stood: GET_UP_POSES.stood,
};

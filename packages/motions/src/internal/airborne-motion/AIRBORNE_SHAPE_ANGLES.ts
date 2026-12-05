import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAirborneShape,
} from "@automovie/interface";

/**
 * Each shape's clinical joint angles, degrees `[flexion, abduction, twist]`
 * (provisional).
 */
export const AIRBORNE_SHAPE_ANGLES: Readonly<
  Record<
    IAutoMovieMotionHumanAirborneShape.Shape,
    Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
  >
> = {
  tuck: {
    leftUpperLeg: [120, 0, 0],
    rightUpperLeg: [120, 0, 0],
    leftLowerLeg: [130, 0, 0],
    rightLowerLeg: [130, 0, 0],
  },
  pike: {
    leftUpperLeg: [110, 0, 0],
    rightUpperLeg: [110, 0, 0],
    leftLowerLeg: [0, 0, 0],
    rightLowerLeg: [0, 0, 0],
  },
  layout: {
    leftUpperLeg: [0, 0, 0],
    rightUpperLeg: [0, 0, 0],
    leftLowerLeg: [0, 0, 0],
    rightLowerLeg: [0, 0, 0],
  },
  straddle: {
    leftUpperLeg: [90, 40, 0],
    rightUpperLeg: [90, 40, 0],
    leftLowerLeg: [0, 0, 0],
    rightLowerLeg: [0, 0, 0],
  },
  armsIn: {
    leftUpperArm: [30, -10, 0],
    rightUpperArm: [30, -10, 0],
    leftLowerArm: [120, 0, 0],
    rightLowerArm: [120, 0, 0],
  },
  armsUp: {
    leftUpperArm: [170, 0, 0],
    rightUpperArm: [170, 0, 0],
    leftLowerArm: [0, 0, 0],
    rightLowerArm: [0, 0, 0],
  },
};

import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanDive,
} from "@automovie/interface";

/**
 * Each kind's joint angles at full extent, clinical degrees, for a dive to
 * the performer's left; a dive to the right mirrors the arms (provisional).
 */
export const SHAPES: Readonly<
  Record<
    IAutoMovieMotionHumanDive.Kind,
    Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
  >
> = {
  dive: {
    leftUpperArm: [0, 175, 0],
    rightUpperArm: [10, 160, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
    leftUpperLeg: [20, 10, 0],
    rightUpperLeg: [10, 0, 0],
    leftLowerLeg: [20, 0, 0],
    rightLowerLeg: [30, 0, 0],
    // The toes the toe-off bent relax in the air.
    leftToes: [0, 0, 0],
    rightToes: [0, 0, 0],
  },
  slide: {
    spine: [-5, 0, 0],
    leftUpperLeg: [60, 0, 0],
    leftLowerLeg: [5, 0, 0],
    rightUpperLeg: [55, 0, 0],
    rightLowerLeg: [60, 0, 0],
    leftUpperArm: [-10, 30, 0],
    rightUpperArm: [-20, 30, 0],
    leftLowerArm: [60, 0, 0],
    rightLowerArm: [70, 0, 0],
  },
};

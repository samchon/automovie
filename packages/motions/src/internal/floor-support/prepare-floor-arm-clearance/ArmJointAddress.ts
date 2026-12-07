import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
} from "@automovie/interface";

/** A displayed arm joint's address in the two clinical arm frames. */
export type ArmJointAddress = readonly [
  AutoMovieHumanSide,
  keyof IAutoMovieMotionHumanArmClearance.IArm,
];

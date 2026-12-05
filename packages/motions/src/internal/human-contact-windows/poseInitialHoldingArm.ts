import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * The joints of an arm that holds a prop from the film's start: its upper arm,
 * its elbow's flexion in degrees and a straight wrist.
 */
export function poseInitialHoldingArm(
  side: AutoMovieHumanSide,
  upper: readonly [number, number, number],
  elbow: number,
): IAutoMovieMotionHumanPosture["joints"] {
  return side === "left"
    ? {
        leftUpperArm: upper,
        leftLowerArm: [elbow, 0, 0],
        leftHand: [0, 0, 0],
      }
    : {
        rightUpperArm: upper,
        rightLowerArm: [elbow, 0, 0],
        rightHand: [0, 0, 0],
      };
}

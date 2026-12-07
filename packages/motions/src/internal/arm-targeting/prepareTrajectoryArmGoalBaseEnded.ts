import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * An arm's angles where its trajectory ended, read off the composition's
 * posture there.
 * Parameter side: The arm.
 * Returns: The posture's joints of the arm, those it states.
 */
export function prepareTrajectoryArmGoalBaseEnded(
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture["joints"] {
  return side === "left"
    ? ({
        joints: { leftUpperArm, leftLowerArm, leftHand },
      }: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture["joints"] => ({
        ...(leftUpperArm === undefined ? {} : { leftUpperArm }),
        ...(leftLowerArm === undefined ? {} : { leftLowerArm }),
        ...(leftHand === undefined ? {} : { leftHand }),
      })
    : ({
        joints: { rightUpperArm, rightLowerArm, rightHand },
      }: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture["joints"] => ({
        ...(rightUpperArm === undefined ? {} : { rightUpperArm }),
        ...(rightLowerArm === undefined ? {} : { rightLowerArm }),
        ...(rightHand === undefined ? {} : { rightHand }),
      });
}

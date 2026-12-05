import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A posture's limb goals without one arm's.
 * Parameter side: The arm.
 * Returns: The reader, at the goals.
 */
export function prepareHumanArmObservationLimbs(
  side: AutoMovieHumanSide,
): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieMotionHumanPosture["limbs"] {
  return side === "left"
    ? ({
        leftArm: _,
        ...others
      }: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanPosture["limbs"] =>
        others
    : ({
        rightArm: _,
        ...others
      }: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanPosture["limbs"] =>
        others;
}

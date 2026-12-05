import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A posture with its arms carried: each named arm without a hand goal has its
 * upper arm's abduction raised by its carriage.
 * Parameter carried: Degrees of abduction per arm (`prepareHumanArmCarriage`).
 * Returns: The reader of the posture with the arms carried, at the posture.
 */
export function prepareCarryHumanArmSwing(
  carried: Readonly<Record<AutoMovieHumanSide, number>>,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const { left, right }: Readonly<Record<AutoMovieHumanSide, number>> = carried;
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const { leftUpperArm, rightUpperArm }: IAutoMovieMotionHumanPosture["joints"] =
      posture.joints;
    return {
      ...posture,
      joints: {
        ...posture.joints,
        ...(posture.limbs.leftArm !== undefined || leftUpperArm === undefined
          ? {}
          : {
              leftUpperArm: [
                leftUpperArm[0],
                leftUpperArm[1] + left,
                leftUpperArm[2],
              ],
            }),
        ...(posture.limbs.rightArm !== undefined || rightUpperArm === undefined
          ? {}
          : {
              rightUpperArm: [
                rightUpperArm[0],
                rightUpperArm[1] + right,
                rightUpperArm[2],
              ],
            }),
      },
    };
  };
}

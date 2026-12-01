import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/*
 * A swing: the arm hangs from the shoulder and swings about it as a pendulum,
 * by joint angles and with no goal for the hand (the arm swing of a walk, a
 * run, a jump). The arm's limb goal is released for the window.
 * Parameter side: The arm.
 * Parameter from: Seconds since the action's start from which the arm is written.
 * Parameter to: Seconds since the action's start until which the arm is written.
 * Parameter angles: The shoulder's and the elbow's angles at a second.
 * Returns: The primitive, on the arm's channel.
 */
export function humanArmPhraseSwing(
  side: AutoMovieHumanSide,
  from: number,
  to: number,
  angles: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieMotionHumanArmPhrase.ISwing,
): IAutoMovieMotionHumanPrimitive {
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  return {
    channels: [limb],
    from,
    to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      const swung: IAutoMovieMotionHumanArmPhrase.ISwing = angles(
        posture,
        seconds,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      delete limbs[limb];
      return {
        ...posture,
        joints: {
          ...posture.joints,
          [`${side}UpperArm`]: swung.upper,
          [`${side}LowerArm`]: [swung.elbow, 0, 0],
        },
        limbs,
      };
    },
  };
}

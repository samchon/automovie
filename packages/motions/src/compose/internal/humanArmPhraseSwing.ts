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
 * Parameter start: The time from which the arm is written, seconds since the
 * action's start.
 * Parameter end: The time until which the arm is written.
 * Parameter angles: The shoulder's and the elbow's angles at a time.
 * Returns: The primitive, on the arm's channel.
 */
export function humanArmPhraseSwing(
  side: AutoMovieHumanSide,
  start: number,
  end: number,
  angles: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanArmPhrase.ISwing,
): IAutoMovieMotionHumanPrimitive {
  return {
    channels: [side === "left" ? "leftArm" : "rightArm"],
    start: start,
    end: end,
    write:
      side === "left"
        ? (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieMotionHumanPosture => {
            const swung: IAutoMovieMotionHumanArmPhrase.ISwing = angles(
              posture,
              t,
            );
            const { leftArm: _, ...limbs } = posture.limbs;
            return {
              ...posture,
              joints: {
                ...posture.joints,
                leftUpperArm: swung.upper,
                leftLowerArm: [swung.elbow, 0, 0],
              },
              limbs,
            };
          }
        : (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieMotionHumanPosture => {
            const swung: IAutoMovieMotionHumanArmPhrase.ISwing = angles(
              posture,
              t,
            );
            const { rightArm: _, ...limbs } = posture.limbs;
            return {
              ...posture,
              joints: {
                ...posture.joints,
                rightUpperArm: swung.upper,
                rightLowerArm: [swung.elbow, 0, 0],
              },
              limbs,
            };
          },
  };
}

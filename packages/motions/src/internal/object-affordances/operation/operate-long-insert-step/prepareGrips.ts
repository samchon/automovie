import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { HumanHandShape } from "../../../hand-kinematics/presets/HumanHandShape";

import { SIDES as HUMAN_HAND_SIDES } from "../../../hand-placement/human-hand/SIDES";

/**
 * The finger joints a posture holds in both hands, for a walk spliced into an
 * act whose hands keep their grips: the walk shapes its hands relaxed.
 * Returns: The reader of the finger and thumb joints a posture holds.
 */
export function prepareGrips(): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture["joints"] {
  const bones: readonly string[] = HUMAN_HAND_SIDES.flatMap(
    (hand: (typeof HUMAN_HAND_SIDES)[number]): string[] =>
      Object.keys(HumanHandShape(hand, "relaxed")),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const joints: Record<
      string,
      IAutoMovieMotionHumanPosture["joints"]["hips"]
    > = {};
    const heldJoints: Readonly<typeof joints> = posture.joints;
    for (const bone of bones) {
      const held: readonly [number, number, number] | undefined =
        heldJoints[bone];
      if (held !== undefined) joints[bone] = held;
    }
    return joints;
  };
}

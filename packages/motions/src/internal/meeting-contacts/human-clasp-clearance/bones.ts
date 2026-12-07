import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { HUMAN_GRIP_CLOSING } from "../../grasp/HUMAN_GRIP_CLOSING";
import { prepareHumanGripBones } from "../../pickup/prepareHumanGripBones";

/**
 * The bones the clasp's digit, forearm and closure geometry reads: one
 * side's lower arm, hand and power-grip digit bones.
 *
 * @param side The hand.
 * @returns A fresh name set.
 */
export function bones(
  side: AutoMovieHumanSide,
): readonly AutoMovieHumanoidBone[] {
  // No bone twice: `humanGripBones` names a digit's three bones by that
  // digit's own name, and no digit is the forearm or the hand.
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  return [
    `${side}LowerArm`,
    `${side}Hand`,
    ...HUMAN_GRIP_CLOSING.power.flatMap(
      (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
        bonesOf(digit),
    ),
  ];
}

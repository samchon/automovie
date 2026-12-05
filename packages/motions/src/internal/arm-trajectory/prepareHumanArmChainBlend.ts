import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareBlendHumanJointBetween } from "../joint-interpolation/prepareBlendHumanJointBetween";

/**
 * Prepare the three canonical joint blends of one arm's intervals.
 */
export function prepareHumanArmChainBlend(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
) => (u: number) => IAutoMovieMotionHumanArmClearance.IArm {
  const left: boolean = side === "left";
  const upperBone: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowerBone: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const handBone: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const upperOf: ReturnType<typeof prepareBlendHumanJointBetween> =
    prepareBlendHumanJointBetween(body, upperBone);
  const lowerOf: ReturnType<typeof prepareBlendHumanJointBetween> =
    prepareBlendHumanJointBetween(body, lowerBone);
  const handOf: ReturnType<typeof prepareBlendHumanJointBetween> =
    prepareBlendHumanJointBetween(body, handBone);
  return (
    from: IAutoMovieMotionHumanArmClearance.IArm,
    to: IAutoMovieMotionHumanArmClearance.IArm,
  ): ((u: number) => IAutoMovieMotionHumanArmClearance.IArm) => {
    const upper: (u: number) => readonly [number, number, number] =
      upperOf(from.upper, to.upper);
    const lower: (u: number) => readonly [number, number, number] =
      lowerOf(from.lower, to.lower);
    const hand: (u: number) => readonly [number, number, number] =
      handOf(from.hand, to.hand);
    return (u: number): IAutoMovieMotionHumanArmClearance.IArm => ({
      upper: upper(u),
      lower: lower(u),
      hand: hand(u),
    });
  };
}

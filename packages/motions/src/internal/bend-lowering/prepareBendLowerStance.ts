import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanLegGoal } from "../limb-chain-placement/prepareHumanLegGoal";

/** Reopen closed leg goals from the displayed footing of a lowering stance. */
export function prepareBendLowerStance(
  body: IAutoMovieMotionHumanBody,
  { posture, feet }: Pick<IAutoMovieMotionHumanEntryState, "posture" | "feet">,
): (current: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const left: IAutoMovieHumanLimbGoal =
    posture.limbs.leftLeg ??
    prepareHumanLegGoal(body, "left", feet.left, feet.left.planted)(posture);
  const right: IAutoMovieHumanLimbGoal =
    posture.limbs.rightLeg ??
    prepareHumanLegGoal(body, "right", feet.right, feet.right.planted)(posture);
  return (
    current: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    if (
      current.limbs.leftLeg !== undefined &&
      current.limbs.rightLeg !== undefined
    )
      return current;
    return {
      ...current,
      limbs: {
        ...current.limbs,
        leftLeg: current.limbs.leftLeg ?? left,
        rightLeg: current.limbs.rightLeg ?? right,
      },
    };
  };
}

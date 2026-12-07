import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { prepareHeld } from "../grip/prepareHeld";
import type { IHumanLimbBeneath } from "../reach-placement/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "../reach-placement/IHumanLimbBeneathGoal";
import { prepareHumanLimbBeneath } from "../reach-placement/prepareHumanLimbBeneath";
import { entryHand } from "./entryHand";

/**
 * Where a hand is at a second: the wrist goal of the arm's limb track
 * beneath, carried into the world from its input's frame, or the entry
 * pose's hand bone where no part beneath writes the arm then.
 */
export function prepareWristAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): (t: number) => IAutoMovieMotionHumanHand.IWrist {
  const entry: () => IAutoMovieMotionHumanHand.IWrist = prepareHeld(
    (): IAutoMovieMotionHumanHand.IWrist => entryHand(context, side),
  );
  const arm: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  const beneathAt: (t: number) => IHumanLimbBeneath | undefined =
    prepareHumanLimbBeneath(context, arm);
  return (t: number): IAutoMovieMotionHumanHand.IWrist => {
    const beneath: IHumanLimbBeneath | undefined = beneathAt(t);
    if (beneath === undefined) return entry();
    const goal: IHumanLimbBeneathGoal = beneath.goal(t);
    return {
      point: goal.world,
      rotation:
        goal.frame === undefined
          ? goal.rotation
          : AutoMovieEngineQuaternion.multiply(
              goal.frame.rotation,
              goal.rotation,
            ),
    };
  };
}

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanLimbBeneath } from "../reach-placement/IHumanLimbBeneath";
import { prepareHumanLimbBeneath } from "../reach-placement/prepareHumanLimbBeneath";
import type { IHeld } from "./IHeld";

/**
 * The goal the parts beneath hold for a hand at the meeting, or the refusal
 * of a hand none places there.
 */
export function prepareHeldAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  index: number,
): (t: number) => IHeld {
  const held: (t: number) => IHumanLimbBeneath | undefined =
    prepareHumanLimbBeneath(context, side === "left" ? "leftArm" : "rightArm");
  return (t: number): IHeld => {
    const beneath: IHumanLimbBeneath | undefined = held(t);
    if (beneath === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `sides[${index}]`,
        value: side,
        reason: `no part beneath holds the ${side} hand's goal at the meeting, so it has nothing to give with`,
        fix: "give only with the hands a grip or a reach beneath places at the contact",
      });
    return { side, beneath };
  };
}

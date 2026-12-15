import type { IAutoMovieMotionHumanPickUp } from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";

/**
 * Play the public pick up template after a chain's acts.
 * Parameter chain: The chain the act continues.
 * Parameter params: The prop, its handle, the hand and the lift.
 * Returns: The chain after the pick up.
 */
export function humanTabletopPick(
  chain: AutoMovieMotionHumanChain,
  params: IAutoMovieMotionHumanPickUp.IParams,
): AutoMovieMotionHumanChain {
  return chain.play({
    name: "pickUp",
    template: AutoMovieMotionHumanHandling.pickUp,
    params,
  });
}

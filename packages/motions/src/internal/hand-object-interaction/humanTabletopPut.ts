import type { IAutoMovieMotionHumanPutDown } from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";

/**
 * Play the public put down template after a chain's acts.
 * Parameter chain: The chain the act continues.
 * Parameter params: The prop, where it goes and the hand.
 * Returns: The chain after the put down.
 */
export function humanTabletopPut(
  chain: AutoMovieMotionHumanChain,
  params: IAutoMovieMotionHumanPutDown.IParams,
): AutoMovieMotionHumanChain {
  return chain.play(AutoMovieMotionHumanHandling.putDownPlaying(params));
}

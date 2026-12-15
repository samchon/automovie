import type { IAutoMovieMotionHumanTabletop } from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { humanTabletopPick } from "./humanTabletopPick";
import { humanTabletopPut } from "./humanTabletopPut";

/**
 * Carry a stack on its bottom prop to a new place, as a chip stack is pushed
 * to the pot.
 * Parameter chain: The chain the push continues.
 * Parameter params: The stack's bottom prop and its destination.
 * Returns: The chain after the stack is set down.
 */
export function humanTabletopPush(
  chain: AutoMovieMotionHumanChain,
  params: IAutoMovieMotionHumanTabletop.IPush,
): AutoMovieMotionHumanChain {
  const hand: IAutoMovieMotionHumanTabletop.IPush["hand"] =
    params.hand ?? "right";
  return humanTabletopPut(
    humanTabletopPick(chain, {
      prop: params.stack,
      handle: "grip",
      hand,
      lift: 0.01,
    }),
    { prop: params.stack, to: params.to, hand },
  );
}

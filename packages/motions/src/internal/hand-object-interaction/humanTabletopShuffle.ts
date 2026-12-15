import type { IAutoMovieMotionHumanTabletop } from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { humanTabletopPick } from "./humanTabletopPick";
import { humanTabletopPut } from "./humanTabletopPut";

/**
 * Lift a shuffle's two packets, one in each hand, and join them.
 * Parameter chain: The chain the shuffle continues.
 * Parameter params: The two packets' carrying cards, the left packet's top and
 * the deck's place.
 * Returns: The chain after the packets are joined.
 */
export function humanTabletopShuffle(
  chain: AutoMovieMotionHumanChain,
  params: IAutoMovieMotionHumanTabletop.IShuffle,
): AutoMovieMotionHumanChain {
  const lifted: AutoMovieMotionHumanChain = humanTabletopPick(
    humanTabletopPick(chain, {
      prop: params.left,
      handle: "grip",
      hand: "left",
      lift: 0.05,
    }),
    { prop: params.right, handle: "grip", hand: "right", lift: 0.05 },
  );
  return humanTabletopPut(
    humanTabletopPut(lifted, { prop: params.left, to: params.at, hand: "left" }),
    {
      prop: params.right,
      onto: { prop: params.leftTop, point: "top", via: "base" },
      hand: "right",
    },
  );
}

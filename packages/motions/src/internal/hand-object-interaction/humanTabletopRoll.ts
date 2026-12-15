import type { IAutoMovieMotionHumanTabletop } from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { humanTabletopPick } from "./humanTabletopPick";
import { humanTabletopPut } from "./humanTabletopPut";

/**
 * Take a die up and release it onto the table at its place.
 * Parameter chain: The chain the roll continues.
 * Parameter params: The die and its resting place.
 * Returns: The chain after the die rests.
 */
export function humanTabletopRoll(
  chain: AutoMovieMotionHumanChain,
  params: IAutoMovieMotionHumanTabletop.IRoll,
): AutoMovieMotionHumanChain {
  const hand: IAutoMovieMotionHumanTabletop.IRoll["hand"] =
    params.hand ?? "right";
  return humanTabletopPut(
    humanTabletopPick(chain, {
      prop: params.die,
      handle: "grip",
      hand,
      lift: 0.08,
    }),
    { prop: params.die, to: params.to, yaw: 90, hand },
  );
}

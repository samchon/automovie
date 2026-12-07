import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanSkeletonChainAxis } from "./humanSkeletonChainAxis";
import { humanSkeletonChainStart } from "./humanSkeletonChainStart";
import { humanSkeletonChainStop } from "./humanSkeletonChainStop";

/** Axis point at a chain end. */
export function humanSkeletonChainEnd(
  chain: IAutoMovieLoftChain,
  which: "top" | "bottom",
): AutoMovieVector3Tuple {
  return humanSkeletonChainAxis(
    chain,
    which === "top"
      ? humanSkeletonChainStop(chain)
      : humanSkeletonChainStart(chain),
  );
}

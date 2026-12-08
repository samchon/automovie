import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { humanSkeletonChainStart } from "./humanSkeletonChainStart";
import { humanSkeletonChainStop } from "./humanSkeletonChainStop";

/** Axis point at a station, clamped into the chain. */
export function humanSkeletonChainAxis(
  chain: IAutoMovieLoftChain,
  s: number,
): AutoMovieVector3Tuple {
  return AutoMovieEngineLoftChain.axis(
    chain,
    Math.min(
      humanSkeletonChainStop(chain),
      Math.max(humanSkeletonChainStart(chain), s),
    ),
  );
}

import { AutoMovieGeometryLoftChain } from "@automovie/geometry";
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
  return AutoMovieGeometryLoftChain.axis(
    chain,
    Math.min(
      humanSkeletonChainStop(chain),
      Math.max(humanSkeletonChainStart(chain), s),
    ),
  );
}

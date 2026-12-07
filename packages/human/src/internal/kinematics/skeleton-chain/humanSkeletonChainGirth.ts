import {
  AutoMovieEngineLoftChain,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { HUMAN_SKELETON_CHAIN_PHASES } from "./HUMAN_SKELETON_CHAIN_PHASES";
import { humanSkeletonChainStart } from "./humanSkeletonChainStart";
import { humanSkeletonChainStop } from "./humanSkeletonChainStop";

/** Girth radius, perimeter / 2pi, of the section at a station clamped into the chain. */
export function humanSkeletonChainGirth(chain: IAutoMovieLoftChain, s: number): number {
  const ring: AutoMovieVector3Tuple[] = AutoMovieEngineLoftChain.ring(
    chain,
    Math.min(
      humanSkeletonChainStop(chain),
      Math.max(humanSkeletonChainStart(chain), s),
    ),
    HUMAN_SKELETON_CHAIN_PHASES,
  );
  let perimeter: number = 0;
  ring.forEach((p: AutoMovieVector3Tuple, i: number): void => {
    perimeter += AutoMovieEngineSolidVector.distance(ring[(i + 1) % ring.length]!, p);
  });
  return perimeter / (2 * Math.PI);
}

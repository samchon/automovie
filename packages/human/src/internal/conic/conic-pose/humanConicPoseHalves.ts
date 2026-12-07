import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanConicPoseAngles } from "./humanConicPoseAngles";
import { humanConicPoseShare } from "./humanConicPoseShare";

/**
 * The halves that keep every turn's set-back when a path's centres move: `half' = half g(angle) / g(angle')`. At unchanged angles
 * the given array itself is returned.
 */
export function humanConicPoseHalves(
  reference: readonly AutoMovieVector3Tuple[],
  given: number[],
  posed: readonly AutoMovieVector3Tuple[],
): number[] {
  const [from, to]: number[][] = [
    humanConicPoseAngles(reference),
    humanConicPoseAngles(posed),
  ];
  const out: number[] = given.map((half: number, i: number): number =>
    from![i] === to![i]
      ? half
      : (half * humanConicPoseShare(from![i]!)) / humanConicPoseShare(to![i]!),
  );
  return out.every((half: number, i: number): boolean => half === given[i])
    ? given
    : out;
}

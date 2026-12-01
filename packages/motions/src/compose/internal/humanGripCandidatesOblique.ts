import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanGraspHandOblique } from "./humanGraspHandOblique";

/*
 * The tilt about the approach that lays a wrapped part along the power
 * grip's own diagonal, degrees (`humanGraspHandOblique`).
 */
export function humanGripCandidatesOblique(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  return humanGraspHandOblique(body, side);
}

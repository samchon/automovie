import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { humanCarriedGripGapsPrepareGap } from "./humanCarriedGripGapsPrepareGap";

/*
 * Distance in metres beyond the bearing arm's real wrist reach, or at most
 * zero within reach.
 */
export function humanCarriedGripGapsGap(
  bearer: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
  shape?: IAutoMovieMotionHumanCarried.IHold["shape"],
): number {
  return humanCarriedGripGapsPrepareGap(bearer, side, shape)(bones, place);
}

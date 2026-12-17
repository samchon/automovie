import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanSoleProfile } from "./prepareHumanSoleProfile";

/**
 * Prepare a flat-toed foot's ankle-local sole points for changing placements.
 * Parameter body: The unchanged canonical body owning rest joints and sole frames.
 * Parameter side: The foot.
 * Returns: Fresh world sole points in the original socket-then-outline order.
 */
export function prepareHumanFootSole(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3[] {
  const local: readonly IAutoMovieVector3[] = prepareHumanSoleProfile(
    body,
    side,
  );
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): IAutoMovieVector3[] =>
    local.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(
        foot.ankle,
        AutoMovieCoreQuaternion.rotateVector(foot.rotation, point),
      ),
    );
}

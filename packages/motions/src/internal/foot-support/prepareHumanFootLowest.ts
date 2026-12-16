import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_SOCKETS } from "./HUMAN_FOOT_SOCKETS";
import { prepareHumanFootSole } from "./prepareHumanFootSole";
import { prepareHumanSoleProfile } from "./prepareHumanSoleProfile";

/**
 * The height of a placed foot's lowest sole point, flat-toed (`sole`): the
 * point a swing's clearance is measured at, as gait measures the swinging
 * foot's clearance at its lowest point (Winter 1992).
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter owned: Only for materialized placement records inside the footwork fit.
 * Returns: The reader of the least height of its sole's points, world metres,
 * from the foot's placement.
 */
export function prepareHumanFootLowest(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  owned: boolean = false,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  if (owned) {
    const local: readonly IAutoMovieVector3[] = prepareHumanSoleProfile(body, side);
    return (foot: IAutoMovieMotionHumanFoot.IPlacement): number => {
      let low: number = Infinity;
      // Sockets may borrow a caller's point. Keep its coordinate accesses,
      // projecting only the internally generated outline onto world Y.
      for (let i: number = 0; i < local.length; ++i) {
        const y: number = i < HUMAN_FOOT_SOCKETS.length
          ? AutoMovieCoreQuaternion.rotateVector(foot.rotation, local[i]!).y
          : AutoMovieCoreQuaternion.rotateVectorY(foot.rotation, local[i]!);
        low = Math.min(low, foot.ankle.y + y);
      }
      return low;
    };
  }
  const sole: ReturnType<typeof prepareHumanFootSole> = prepareHumanFootSole(body, side);
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
    Math.min(...sole(foot).map((point: IAutoMovieVector3): number => point.y));
}

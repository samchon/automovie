import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compileMotionMinimumY } from "../motion-compiler/demand/compileMotionMinimumY";
import { HUMAN_FOOT_SOCKETS } from "./HUMAN_FOOT_SOCKETS";
import { prepareHumanFootSole } from "./prepareHumanFootSole";
import { prepareHumanSoleProfile } from "./prepareHumanSoleProfile";

/**
 * The height of a placed foot's lowest sole point, flat-toed (`sole`): the
 * point a swing's clearance is measured at, as gait measures the swinging
 * foot's clearance at its lowest point (Winter 1992).
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter placement: A materialized placement has no observable coordinate getters.
 * Returns: The reader of the least height of its sole's points, world metres,
 * from the foot's placement.
 */
export function prepareHumanFootLowest(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  placement: "materialized" | "live" = "live",
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  if (placement === "materialized") {
    const minimum: ReturnType<typeof compileMotionMinimumY> =
      compileMotionMinimumY(
        prepareHumanSoleProfile(body, side),
        HUMAN_FOOT_SOCKETS.length,
      );
    return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
      minimum(foot.rotation, foot.ankle.y);
  }
  const sole: ReturnType<typeof prepareHumanFootSole> = prepareHumanFootSole(
    body,
    side,
  );
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
    Math.min(...sole(foot).map((point: IAutoMovieVector3): number => point.y));
}

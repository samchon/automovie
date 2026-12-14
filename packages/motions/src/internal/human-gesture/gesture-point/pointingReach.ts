import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { POINT_REACH } from "./POINT_REACH";

/**
 * The pointing reach from the shoulder to the fingertip: `POINT_REACH` of the
 * arm plus the point shape's index-tip offset from the wrist.
 */
export function pointingReach(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): number {
  const tip: number = AutoMovieCoreVector3.length(
    humanHandPrepareOffset(body, side, "indexTip", "point")().point,
  );
  return POINT_REACH * (body.measure.upperArm + body.measure.forearm) + tip;
}

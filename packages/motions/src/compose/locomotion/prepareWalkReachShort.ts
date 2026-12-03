import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { WALK_REACH_SHORT_KNEE } from "./WALK_REACH_SHORT_KNEE";

/*
 * Prepare the fixed body's knee-flexed reach for repeated lowering claims.
 * Parameter body: The body whose measured thigh/shank determine reach, fixed
 * while the reader is used.
 * Parameter step: The hip's largest vertical step a frame, metres, for the soft
 * reach (`prepareHumanPostureShort`); a hard reach when absent.
 * Returns: The metre claim for world-metre hip/ankle pairs, bounded below by
 * the leg's length of slack: the thigh and the shank, the most a hip can be
 * lowered toward its ankle; any slack past it claims as little, the ground
 * solve's smooth maximum with none reading it as none.
 */
export function prepareWalkReachShort(
  body: IAutoMovieMotionHumanBody,
  step?: number,
): (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number {
  const read: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number =
    prepareHumanPostureShort(body)(WALK_REACH_SHORT_KNEE, step);
  const least: number = -(body.measure.thigh + body.measure.shank);
  return (hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number =>
    Math.max(least, read(hip, ankle));
}

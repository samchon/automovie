import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";

/*
 * The lowering a stepping leg asks of the root (`walkReach.ground`): the drop
 * that lets it reach its ankle with the knee bent at least `KNEE`
 * (`prepareHumanPostureShort`), floored at the leg's whole length of slack.
 */

/*
 * The least knee flexion of a planted or reaching leg, degrees: held at 10
 * until the posture's lowering (`lowerHumanPosture`) limits the reach softly
 * (soft IK, Nicholas 2009), after which it is the posture's own
 * `HUMAN_POSTURE_KNEE` (5, Perry and Burnfield). Near a straight knee the
 * knee moves cot(flexion) times as far as the hip-to-ankle distance changes,
 * 11.4 at 5° against 5.7 at 10°, and a hard floor at 5° measured a small
 * woman's knee jumping 21 mm in a frame of a sideways stagger. The run reads
 * this floor too, through the walk's ground solve and descent claims it
 * shares (`walk.locomote`), not through a cadence of its own.
 */
export const WALK_REACH_SHORT_KNEE: number = 10;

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

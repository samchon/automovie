import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { HUMAN_MOTION_AUDIT_LIMITS } from "../../human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";

/**
 * The precision of a swing's added abduction for a body, degrees, derived
 * from the motion audit's continuity limit.
 *
 * - The tolerance is the audit's jump
 *   (`HUMAN_MOTION_AUDIT_LIMITS.jump`), 5 mm, in metres: the largest
 *   displacement of a joint centre between two readings that the audit does
 *   not call a jump.
 * - The lever is the arm from the shoulder to the fingertips, the upper arm,
 *   forearm and hand (`IHumanBody.measure`), in metres: the farthest any
 *   point of the arm lies from the joint the abduction turns.
 * - A turn of the shoulder by an angle in radians moves a point at that lever
 *   along an arc of lever times angle, and its chord is no longer, so the
 *   precision is the jump over the lever, radians, times 180 / pi.
 *
 * An abduction found to it therefore moves no point of the arm by more than
 * the audit's jump, and two carriages that differ by it cannot read as one:
 * about 0.38 degrees on the average man, where the search from `SPAN` takes
 * seven halvings.
 * Parameter body: The body.
 * Returns: Degrees.
 */
export function humanArmSwingPrecision(body: {
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "upperArm" | "forearm" | "hand">;
}): number {
  const lever: number =
    body.measure.upperArm + body.measure.forearm + body.measure.hand;
  return (HUMAN_MOTION_AUDIT_LIMITS.jump / lever) * (180 / Math.PI);
}

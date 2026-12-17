import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/**
 * How finely the arm planner resolves the turn about the region's normal at
 * which it lays a held tool's flat face on its region (a phone's screen on
 * the ear), degrees. The face lies flat at every turn about the normal, so
 * the turn spans the whole circle and the planner's nearest-first search
 * keeps the admitted turn nearest the row's tangent
 * (`IAutoMovieMotionHumanTouch.ITouch.turn`); no located measurement bounds
 * how far a phone turns at the ear. The admissible turns have no closed form
 * (each turn's admission reads the whole elbow-swivel circle against the
 * joint ranges and the body), so they are sampled, as finely as the
 * admission tells two places apart: between neighbouring candidates no point
 * of the hand moves farther than the trajectory's tolerance
 * (`HUMAN_ARM_TRAJECTORY_TOLERANCE`). The hand lies within its length of
 * the turn's axis through the contact, so the step is that tolerance over
 * the hand's length, in radians: about 0.3 degrees on an average man.
 * Parameter body: The body.
 * Parameter offset: The wrist-to-pivot distance for an aimed tool, metres.
 * Returns: The resolution, degrees.
 */
export function turnResolution(
  body: IAutoMovieMotionHumanActionContext["body"],
  offset: number = 0,
): number {
  return (
    ((HUMAN_ARM_TRAJECTORY_TOLERANCE /
      1000 /
      (body.measure.hand +
      offset)) *
      180) /
    Math.PI
  );
}

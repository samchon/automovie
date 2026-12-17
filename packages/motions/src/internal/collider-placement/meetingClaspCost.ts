import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import type { IMeetingClaspPalm } from "./IMeetingClaspPalm";

/** Rank the reached pair by its worse hand and the elbow's arc from its hint. */
export function meetingClaspCost(
  reach: IAutoMovieMotionHumanGrasp.IReach,
  palm: IMeetingClaspPalm,
): number {
  return reach.miss +
    (1000 *
    reach.departure *
    Math.PI *
    palm.role.body.measure.upperArm) / 180;
}

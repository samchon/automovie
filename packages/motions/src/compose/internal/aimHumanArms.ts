import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { humanArmObservationAim } from "./humanArmObservationAim";

/*
 * Every planned arm's goal at one instant as the plan perceives it
 * (`humanArmObservationAim`), solved once with the instant's posture so far
 * by the reader that owns that posture (`motionHumanArmPlannedReads`). A
 * goal whose hand target places its elbow by the elbow search searches it
 * cold, so its elbow is the circle's least-strain place at that instant
 * whatever the instants read before it.
 * Parameter carries: The planned arms, in the problem's order.
 * Parameter posture: The posture so far at the instant.
 * Parameter seconds: The instant.
 * Parameter source: The plan's FK source.
 * Parameter projection: The body's ROM projector.
 * Returns: Each arm's goal, in the carries' order.
 */
export function aimHumanArms(
  carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[],
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  source: IAutoMoviePoseResolution.ISource | undefined,
  projection: IAutoMovieMotionHumanPosture.Projection,
): IAutoMovieHumanLimbGoal[] {
  return carries.map(
    (carry: IAutoMovieMotionHumanArmPlanned.IPlanned): IAutoMovieHumanLimbGoal =>
      humanArmObservationAim(carry, posture, seconds, source, projection),
  );
}

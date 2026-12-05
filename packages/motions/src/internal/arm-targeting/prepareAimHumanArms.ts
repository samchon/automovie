import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmObservationAim } from "../arm-observation/prepareHumanArmObservationAim";

/**
 * Every planned arm's goal at one instant as the plan perceives it
 * (`humanArmObservationAim`), solved once with the instant's posture so far
 * by the reader that owns that posture (`motionHumanArmPlannedReads`). A
 * goal whose hand target places its elbow by the elbow search searches it
 * cold, so its elbow is the circle's least-strain place at that instant
 * whatever the instants read before it.
 * Parameter carries: The planned arms, in the problem's order.
 * Returns: The reader of each arm's goal, in the carries' order, at the posture
 * so far at a time, that time and the body's ROM projector.
 */
export function prepareAimHumanArms(
  carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[],
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  projection: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieHumanLimbGoal[] {
  const aims: ReturnType<typeof prepareHumanArmObservationAim>[] = carries.map(
    (
      carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
    ): ReturnType<typeof prepareHumanArmObservationAim> =>
      prepareHumanArmObservationAim(carry),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieHumanLimbGoal[] =>
    aims.map(
      (
        aim: ReturnType<typeof prepareHumanArmObservationAim>,
      ): IAutoMovieHumanLimbGoal => aim(posture, t, projection),
    );
}

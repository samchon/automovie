import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";
import { prepareHumanArmObservationReachingGoal } from "../../../arm-observation/prepareHumanArmObservationReachingGoal";
import { prepareHumanArmTargetGoal } from "../../../arm-targeting/prepareHumanArmTargetGoal";

import type { IPrepared as IGestureHandsPrepared } from "./IPrepared";

/**
 * The shortest transport that keeps one moving arm within the audit's travel
 * bound between an arm and the hand on a stroke goal
 * (`humanArmObservationReachingGoal`), which the gesture's
 * preparation and retraction last at least: a time read off the hand's
 * straight distance alone asks an arm whose fingertips sweep a longer arc to
 * pass the bound on any path.
 * Parameter body: The body.
 * Parameter side: The moving hand.
 * Parameter from: The arm at the transport's other end: the entry's or the
 * rest's.
 * Parameter hand: The hand's prepared geometry.
 * Parameter maximumSpeed: Optional elbow and wrist travel limit in metres per
 * second.
 * Returns: For the posture before the arms the arm moves in and the stroke's
 * goal at the transport's stroke end, seconds.
 */
export function prepareReaching(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmAngles.IAngles,
  hand: IGestureHandsPrepared,
  maximumSpeed?: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieMotionHumanGestureStroke.IHand,
) => number {
  const reaching: ReturnType<typeof prepareHumanArmObservationReachingGoal> =
    prepareHumanArmObservationReachingGoal(body, side, maximumSpeed);
  const goalOf: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(body, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieMotionHumanGestureStroke.IHand,
  ): number =>
    reaching(posture, from, goalOf(hand.hand(posture, goal, 1).request));
}

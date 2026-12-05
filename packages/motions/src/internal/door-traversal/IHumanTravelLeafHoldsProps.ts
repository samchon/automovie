import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/*
 * Whether the arm keeps the hand on the handle from where the person stands:
 * the first second of the leaf's swing at which the arm's own fit, on the
 * standing posture, leaves the wrist more than `HOLD` from the grasp or turns
 * the hand off the grasp's attitude. Part of `HumanTravelLeaf.openDoor`, which
 * walks with the leaf from the take when standing loses the handle.
 *
 * The grasp is the one `AutoMovieMotionHumanGrip.on` closes at the take
 * (`motionHumanGripChoice`), bound to the handle's site there and carried with
 * the site's live frame, the way MoveIt binds an attached body to its link
 * (`AttachedBody::computeTransform`, the link's live transform times the pose
 * stored at attachment). The fit is the arm's closed form on the standing
 * posture, as an IK job reports whether its target was reached (ozz-animation's
 * `IKTwoBoneJob`): its wrist within `HOLD` farther from the grasp than at the
 * take, and its hand's turn from the fit at the take within the turn the arm's
 * planner holds a fixed grasp to (`AutoMovieEngineRomTolerance`,
 * `HumanArmTrajectoryTerms.TURN`). The take itself is the reach's to make: a
 * handle below or beyond the standing reach is met by the reach's own recourse,
 * and the walk keeps the take relation, so it cannot mend a take. The swing is
 * judged against the take, on the base the reach takes the handle from: the
 * standing posture leant forward about the hips by the least lean that brings
 * the grasp within the arm's reach at the take (the `lean` of
 * `AutoMovieMotionHumanReach.measure`, laid by `humanTrunkPoseTip`), as
 * master's door law judged its hold on the base lowered over a low handle. The fit places the elbow by its
 * hint alone, so it may lose the handle where the planner's swivel would keep
 * it, and the walk is then taken a little sooner.
 *
 * The arm is fitted only at the swing's knots: the take, the rest, the
 * leaf's largest turn and the handle's farthest point from the shoulder, which
 * the handle's closed-form frame alone locates at every reading. Between two
 * knots the fit is added at the middle only where the miss there leaves the
 * line between its ends by more than `HOLD` (AutoKnots, Vitenti et al. 2024),
 * so a swing the standing arm holds throughout costs a handful of fits.
 */
/**
 * What the check reads: the hand, the handle, the take, the last second of
 * the swing and the standing base.
 */
export interface IHumanTravelLeafHoldsProps {
  /** The gripping hand. */
  side: AutoMovieHumanSide;

  /** The handle's site on the door. */
  handle: IAutoMovieMotionFrameTargetSite;

  /** The second the hand has closed on the handle, from the act's start. */
  take: number;

  /** The last second the leaf moves. */
  rests: number;

  /**
   * Seconds between two readings of the handle's frame, and the shortest
   * interval the fit is refined to.
   */
  tick: number;

  /** The standing base the hold is judged on. */
  standing: IAutoMovieMotionHumanActionPlan;
}

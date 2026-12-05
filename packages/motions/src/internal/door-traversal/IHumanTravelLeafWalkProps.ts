import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/*
 * The walk a person takes with a door they pull open, the hand on its handle:
 * the stance the hand took the handle from, kept in the leaf's frame and walked
 * on the handle's clock. Part of `HumanTravelLeaf.openDoor`.
 *
 * The stance is bound to the leaf at the take the way an attached body is
 * bound to its link (moveit2 5399d2990c18,
 * `moveit_core/robot_state/src/attached_body.cpp`,
 * `AttachedBody::computeTransform`: the link's live transform times the pose
 * stored at attachment): at each second the pelvis's floor point is the
 * handle's live point less the take's handle-to-stance offset turned by the
 * leaf's turn about the vertical since the take, and the heading is the
 * entry's turned by the same angle. A leaf turns about its hinge, so the
 * stance turns about the hinge too: the walk goes along those stances facing
 * the hinge at the angle it faced it at the take
 * (`IAutoMovieMotionHumanWalkFacingToward`), backward and round the leaf as
 * it comes toward the person. Master's `HumanTravelLeafWalk` is the law this
 * ports.
 *
 * The person drives the door, so the walk is played on the handle's clock
 * (`walkPaced`): at each second the body has gone the share of its own way that
 * the stance has gone of its own, setting off as the leaf does, never stepping
 * faster than the walk's fastest cadence (`HURRY`), and closing at its own pace
 * once the leaf rests. The walk is the gait of the speed the leaf carries the
 * stance at (`gaitFor`): a slower leaf asks shorter steps, a step's length
 * growing as the 0.577th power of the speed, and a swing drawn out at most
 * 1.5 times, the rest of each step in double support, as a person walking
 * very slowly does (Wu, Simpson, van Asseldonk, van der Kooij and Ijspeert
 * 2019, Sci Rep 9:18079). Where the leaf runs slower than that gait, the body
 * waits for the stance in double support and takes each swing at its own pace
 * or faster once the stance reaches it. The cap bounds the plan's clock rate as TOTG bounds a
 * path's velocity by its velocity-limit curve (moveit2,
 * `moveit_core/trajectory_processing/src/time_optimal_trajectory_generation.cpp`,
 * `getVelocityMaxPathVelocity`). Humanoid loco-manipulation plans the feet the
 * same way, so the hand's target stays inside the arm's reachable region along
 * the object's path (Murooka et al. 2025, arXiv:2508.11275).
 */
/**
 * What the walk reads: the act's length, the instant the hand has closed on
 * the handle, and the handle's site.
 */
export interface IHumanTravelLeafWalkProps {
  /** The act's length, seconds. */
  duration: number;

  /** The second the hand has closed on the handle, from the act's start. */
  take: number;

  /** The handle's site on the door. */
  handle: IAutoMovieMotionFrameTargetSite;

  /** The gripping hand. */
  side: AutoMovieHumanSide;

  /** The standing base, kept while the arm holds the handle from it. */
  standing: IAutoMovieMotionHumanActionPlan;
}

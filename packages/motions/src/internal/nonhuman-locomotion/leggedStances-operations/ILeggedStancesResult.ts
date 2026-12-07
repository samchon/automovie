import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
} from "@automovie/interface";

/**
 * Every foot's stances from the strides, and the cues they give.
 *
 * Each stride lands each foot once: at its touchdown turn of the stride's own
 * clock, lifting a duty factor of a stride later. On a flying start a virtual
 * stride of the first row says which feet stand at the start.
 *
 * At a stop (a pause on the trajectory, or its end) the stride clock stands still.
 * A foot in the air then finishes its swing at the gait's slowest cadence and
 * stays down, so the animal halts square on all four feet (a halt fades in and
 * ends square, FEI Dressage Judging Manual 2024); at the trajectory's end it stays
 * down for good. A departure, from the plan's starting stand or after a pause,
 * starts its stride afresh: every foot is down, and its stance lasts until the
 * departing stride lifts it, so the feet lift one by one in the new gait's
 * order, the first at the departure. A stride the trajectory halts in lands
 * nothing after the departure.
 *
 * A trajectory that ends moving ends its stride clock with it
 * (`AutoMovieEngineMotionCycle.prepareFromDistance` reads no distance past the end),
 * though the gait goes on past the take. There each touchdown and lift-off past
 * the end is the clock's turn run on at its period at the end, so a foot in the
 * air at the end swings toward the landing its gait gives it, as a legged
 * controller predicts the next foothold from the body's velocity over the
 * remaining swing (Cheetah-Software c71c5a1,
 * user/MIT_Controller/Controllers/convexMPC/ConvexMPCLocomotion.cpp, MIT: `Pf =
 * p + R (p_hip + v swingTimeRemaining)`), and a foot down at the end keeps the
 * plant of its whole stance. Each foot's stances stop at its first touchdown
 * past the end, and the cues name no touchdown or lift-off past it.
 */
export interface ILeggedStancesResult<Effector extends string> {
  stances: IAutoMovieMotionLegged.IStance<Effector>[];
  instants: IAutoMovieMotionEntityPlan.IInstant[];
}

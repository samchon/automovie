import type { IAutoMovieMotionCycle, IAutoMovieMotionEntityPlan } from "@automovie/interface";
import type { IVehicleRollSample } from "../vehicleRoll";

/*
 * A pedalled chain drive as a rider works it: the crank's angle, its cycle,
 * its top dead centres, the gear shifts and the freewheeling stretches.
 *
 * One turn of the crank rolls the driven wheel one development, its
 * circumference times the chainring's teeth over the sprocket's. The rider
 * shifts to the gear whose cadence at the wheel's speed lies nearest the
 * preferred cadence, nearest in ratio: the gear changes where the speed
 * crosses the geometric mean of two adjacent gears' preferred speeds. The
 * crank stops while the bicycle freewheels: through an authored coast, and
 * through a corner leaned at or past the pedal's strike angle, where road
 * cycling coaching has the rider coast with the outside pedal down and resume
 * on the exit (Cycling Weekly, Bike handling techniques: cornering,
 * https://cyclingweekly.com/fitness/training/bike-handling-techniques-improve-cornering-148960).
 * The rider times the
 * last revolution before such a corner so the outside pedal arrives at the
 * bottom. Distribute the correction over pedalled angle on a minimum-jerk
 * share, using the forward equivalent if a short lead-in cannot slow the
 * crank without reversing. A ride
 * under a chain is admitted only forward, so the roll never decreases. The
 * left arm is up at whole turns and the right at half turns: the top dead
 * centres.
 */
/* A prepared chain drive. */
export interface IPreparedVehicleChain<Link extends string> {
  /* The crank's link. */
  link: Link;

  /* The crank's value at a time, degrees. */
  crank(t: number, sample?: IVehicleRollSample): number;

  /* The crank's cycle, named `crank`. */
  cycle: IAutoMovieMotionCycle;

  /* The top dead centres, shifts, coasts and corner freewheels. */
  instants: IAutoMovieMotionEntityPlan.IInstant[];
}

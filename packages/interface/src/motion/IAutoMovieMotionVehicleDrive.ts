import type { IAutoMovieEntity } from "../entity/IAutoMovieEntity";
import type { IAutoMovieVehicle } from "../entity/IAutoMovieVehicle";
import type { IAutoMovieMotionCourse } from "./IAutoMovieMotionCourse";
import type { IAutoMovieMotionEntityPlan } from "./IAutoMovieMotionEntityPlan";
import type { IAutoMovieMotionGround } from "./IAutoMovieMotionGround";

/**
 * Data and callback contracts of a vehicle's planned ride: what
 * `AutoMovieMotionVehicle.drive` reads and returns.
 *
 * A ride is the vehicle entity's pose as a pure function of film seconds: its
 * root on the course, leaned, sprung or floated as its sheet says, and every
 * named link's value (steering column, road wheels' steer and spin, struts,
 * pedals, crank, fork, oars). It publishes each wheel's spin, a chain drive's
 * crank and a hull's stroke as cycles, and the course's instants with the
 * crank's top dead centres and the oars' catches, so a driver's, rider's or
 * rower's law phase-locks to them instead of re-deriving them.
 */
export namespace IAutoMovieMotionVehicleDrive {
  /** A vehicle driven along a course. */
  export interface IProps<Link extends string = string> {
    /** The vehicle's entity: its rig names every link the sheet names. */
    entity: IAutoMovieEntity<Link>;

    /** The vehicle's kinematic sheet. */
    vehicle: IAutoMovieVehicle<Link>;

    /** The planned course the root follows (`AutoMovieEngineMotionCourse.plan`). */
    course: IAutoMovieMotionCourse.IPlan;

    /**
     * The surface under the vehicle at a film second: the road a ground fit
     * sets the tyres and struts on, or the water a hull floats on, such as a
     * sea sampled at that second. The course's own height when absent.
     *
     * @param seconds Film seconds.
     * @returns The surface then.
     */
    surface?: (seconds: number) => IAutoMovieMotionGround;

    /**
     * Stretches a chain drive freewheels, in course metres, increasing and not
     * overlapping, such as a coast or a stretch the bicycle is wheeled by hand:
     * the crank holds through each. None when absent.
     */
    coasts?: readonly ICoast[];

    /**
     * The rider's preferred pedalling cadence, revolutions a minute; positive.
     * A chain drive with several gears is shifted to the gear whose cadence is
     * nearest it. 80 when absent: the cadence active recreational cyclists
     * choose, against above 90 for professionals (Mater, Clos and Lepers,
     * Effect of Cycling Cadence on Neuromuscular Function: A Systematic Review,
     * 2021, https://pmc.ncbi.nlm.nih.gov/articles/PMC8345521/).
     */
    cadence?: number;
  }

  /** A freewheeling stretch of the course. */
  export interface ICoast {
    /** Where it begins, course metres from the start; nonnegative. */
    from: number;

    /** Where it ends, course metres from the start; after `from`. */
    to: number;
  }

  /** A planned ride. */
  export interface ISuccess<Link extends string = string> {
    /** Marks the planned result, as against a refusal. */
    success: true;

    /** The vehicle's plan. */
    plan: IAutoMovieMotionEntityPlan<Link>;
  }

  /**
   * A ride the vehicle cannot make: a bend tighter than its lock, a lean past
   * its limit, a curvature step its steering cannot follow, a reversed leg its
   * chain cannot pedal, or a sheet whose links the rig lacks. Its fields are
   * the course's failure's, so an author fixes either the same way.
   */
  export type IFailure = IAutoMovieMotionCourse.IFailure;

  /** A planned ride or why it cannot be made. */
  export type IResult<Link extends string = string> = ISuccess<Link> | IFailure;
}

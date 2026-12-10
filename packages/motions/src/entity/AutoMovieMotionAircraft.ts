import {
  AutoMovieEngineMotionFlight,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectoryFailure,
} from "@automovie/interface";

import {
  along as alongImplementation,
  flight as flightImplementation,
} from "../internal/nonhuman-transport/aircraft";

/** Fixed-wing aircraft and glider actions on the film clock. */
export namespace AutoMovieMotionAircraft {
  /** A fixed-wing entity and its authored three-dimensional course. */
  export interface IFlight<Link extends string> {
    /** The rig whose origin follows the course, with +Y up and +Z forward. */
    entity: IAutoMovieEntity<Link>;

    /** The start, ordered flight legs and admission limits. */
    course: AutoMovieEngineMotionFlight.IProps;

    /**
     * The link that carries the propeller's blades: a free continuous joint
     * turning about the body's Z axis. Absent for a glider.
     */
    propeller?: NoInfer<Link>;
  }

  /** A fixed-wing entity on a prepared trajectory. */
  export interface IAlong<
    Link extends string,
  >
    extends AutoMovieEngineMotionFlight.IAlong {
    /** The rig whose origin follows the trajectory, with +Y up and +Z forward. */
    entity: IAutoMovieEntity<Link>;

    /**
     * The link that carries the propeller's blades: a free continuous joint
     * turning about the body's Z axis. Absent for a glider.
     */
    propeller?: NoInfer<Link>;
  }

  /** An entity pose plan or the owning flight kernel's refusal. */
  export type IResult<Link extends string> =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionFlight.RefusalKind>;

  /** A missing or incompatible propeller link. */
  export interface IBindingRefusal extends IAutoMovieMotionTrajectoryFailure {
    /** The origin of the refusal. */
    type: "propellerBinding";
  }

  /**
   * Stage a fixed-wing takeoff, flight or landing on authored legs.
   *
   * A straight leg can show a climb, cruise or glider descent. Turn, loop
   * and roll legs set the manoeuvre order. The kernel supplies `leg1Start`
   * and subsequent leg starts, plus `rotate`, `liftoff`, `flare` and
   * `touchdown` when those phases occur. All cues use film seconds.
   *
   * A bound propeller turns clockwise as seen from the cockpit at the engine
   * speed of a Cessna 172S's handbook: full power, 2350 rpm, through a
   * take-off and a climb; cruise power, 2550 rpm, in level flight; idle,
   * 600 rpm, through a descent and a landing. A loop or a roll keeps the
   * power set before it. The engine opens at idle when the flight starts at
   * rest, else at its start's power, and the throttle moves over 3 s from
   * one setting to the next, so the speed never steps. The joint holds its
   * end travels outside the flight.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
   * @see {@link https://www.befa.org/wp-content/uploads/2019/12/POH-Cessna-172S.pdf | Cessna 172S Pilot's Operating Handbook, sections 4 and 5}
   * @param props The entity, its course and any propeller.
   * @returns The root pose plan, with the propeller turning and every other
   *   rig joint at rest; the unchanged flight refusal for the legs, speed,
   *   bank, roll, load or touchdown sink; or a `propellerBinding` refusal for
   *   a propeller that is not a free continuous joint about the body's Z axis.
   */
  export function flight<Link extends string>(
    props: IFlight<Link>,
  ): IResult<Link> | IBindingRefusal {
    return flightImplementation<Link>(props);
  }

  /**
   * Stage a banked pass along an already timed trajectory.
   *
   * Author a trajectory transition where bank should change gradually.
   * The entity plan keeps the trajectory's film clock and named instants.
   * A bound propeller turns clockwise as seen from the cockpit at a Cessna
   * 172S's cruise power, 2550 rpm, and holds its end travels outside the
   * pass.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
   * @see {@link https://www.befa.org/wp-content/uploads/2019/12/POH-Cessna-172S.pdf | Cessna 172S Pilot's Operating Handbook, section 5}
   * @param props The entity, prepared trajectory, optional bank limit and any
   *   propeller.
   * @returns The root pose plan, with the propeller turning and every other
   *   rig joint at rest; the unchanged bank refusal when a declared bend
   *   exceeds the limit; or a `propellerBinding` refusal for a propeller that
   *   is not a free continuous joint about the body's Z axis.
   */
  export function along<Link extends string>(
    props: IAlong<Link>,
  ): IResult<Link> | IBindingRefusal {
    return alongImplementation<Link>(props);
  }
}

import {
  AutoMovieEngineMotionFlight,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

import { bindEntityRootMotion } from "./internal/bindEntityRootMotion";

/** Fixed-wing aircraft and glider actions on the film clock. */
export namespace AutoMovieMotionAircraft {
  /** A fixed-wing entity and its authored three-dimensional course. */
  export interface IFlight<Link extends string> {
    /** The rig whose origin follows the course, with +Y up and +Z forward. */
    entity: IAutoMovieEntity<Link>;

    /** The start, ordered flight legs and admission limits. */
    course: AutoMovieEngineMotionFlight.IProps;
  }

  /** A fixed-wing entity on a prepared trajectory. */
  export interface IAlong<
    Link extends string,
  >
    extends AutoMovieEngineMotionFlight.IAlong {
    /** The rig whose origin follows the trajectory, with +Y up and +Z forward. */
    entity: IAutoMovieEntity<Link>;
  }

  /** An entity pose plan or the owning flight kernel's refusal. */
  export type IResult<Link extends string> =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionFlight.RefusalKind>;

  /**
   * Stage a fixed-wing takeoff, flight or landing on authored legs.
   *
   * A straight leg can show a climb, cruise or glider descent. Turn, loop
   * and roll legs set the manoeuvre order. The kernel supplies `leg1Start`
   * and subsequent leg starts, plus `rotate`, `liftoff`, `flare` and
   * `touchdown` when those phases occur. All cues use film seconds.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapters 3, 6, 9 and 10}
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/glider_handbook | FAA Glider Flying Handbook, chapters 5 and 7}
   * @param props The entity and its course.
   * @returns The root pose plan, with all rig joints at rest, or the unchanged
   *   flight refusal for the legs, speed, bank, roll, load or touchdown sink.
   */
  export function flight<Link extends string>(
    props: IFlight<Link>,
  ): IResult<Link> {
    const course: ReturnType<typeof AutoMovieEngineMotionFlight.prepare> =
      AutoMovieEngineMotionFlight.prepare(props.course);
    return course.success
      ? bindEntityRootMotion(props.entity, course.value)
      : course;
  }

  /**
   * Stage a banked pass along an already timed trajectory.
   *
   * Author a trajectory transition where bank should change gradually.
   * The entity plan keeps the trajectory's film clock and named instants.
   *
   * @see {@link https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook | FAA Airplane Flying Handbook, chapter 3, turns}
   * @param props The entity, prepared trajectory and optional bank limit.
   * @returns The root pose plan, with all rig joints at rest, or the unchanged
   *   bank refusal when a declared bend exceeds the limit.
   */
  export function along<Link extends string>(props: IAlong<Link>): IResult<Link> {
    const course: ReturnType<typeof AutoMovieEngineMotionFlight.along> =
      AutoMovieEngineMotionFlight.along(props);
    return course.success
      ? bindEntityRootMotion(props.entity, course.value)
      : course;
  }
}

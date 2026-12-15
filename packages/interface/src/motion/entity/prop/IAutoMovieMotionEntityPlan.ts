import type { IAutoMovieEntity } from "../../../entity/IAutoMovieEntity";
import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionCycle } from "../../schedule/IAutoMovieMotionCycle";
import type { IAutoMovieMotionFrameSample } from "../../frame/IAutoMovieMotionFrameSample";
import type { IAutoMovieMotionPose } from "../../schedule/IAutoMovieMotionPose";

/**
 * An entity's planned movement: its pose as a pure function of film seconds,
 * with the cycles and named instants others synchronise to.
 *
 * The non-human laws produce it (a gait on a trajectory, a drive, an elevator's
 * trip, a door swinging on its closer). Before `from` the plan holds its first
 * pose and after `to` its last. The instants are computed when the plan is made
 * (footfalls, a crank's top dead centres, an arrival), so a person's action can
 * start at one without re-deriving the entity's timing.
 */
export interface IAutoMovieMotionEntityPlan<Link extends string = string> {
  /** The entity planned. */
  entity: IAutoMovieEntity<Link>;

  /** The film second the movement begins. */
  start: number;

  /**
   * The film second it ends, at least `from`; `Infinity` for one that never
   * settles.
   */
  end: number;

  /**
   * The entity's pose at a film second.
   *
   * @param t Film seconds.
   * @returns The pose.
   */
  pose(t: number): IAutoMovieMotionPose<Link>;

  /**
   * The entity's root rigid transform at a film second, matching `pose(t).root`
   * without computing unrequested joint channels.
   *
   * @param t Film seconds.
   * @returns The root transform.
   */
  root?(t: number): IAutoMovieRigidTransform;

  /**
   * The root's derivatives at a film second, in closed form where the law has
   * them.
   *
   * @param t Film seconds.
   * @returns The sample, or null when the law has no closed form there.
   */
  rate(t: number): IAutoMovieMotionFrameSample | null;

  /** The periodic clocks the movement publishes; none when empty. */
  cycles: IAutoMovieMotionCycle[];

  /** The named instants, in film-second order. */
  instants: IAutoMovieMotionEntityPlan.IInstant[];
}

/** Companion types of {@link IAutoMovieMotionEntityPlan}. */
export namespace IAutoMovieMotionEntityPlan {
  /** A named instant of a plan. */
  export interface IInstant {
    /** Its name (`leftForeTouchdown3`, `leftTopDeadCentre`, `arrival`). */
    name: string;

    /** Its film second. */
    time: number;
  }
}

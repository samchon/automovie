import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Moves a limb through goals, strokes and paths as one planned trajectory,
 * strikes at speed, redirects a reach, and measures a target against a limb's
 * reach.
 *
 * The trajectory joins minimum-jerk segments with matched rate and
 * acceleration at every stage (Flash and Hogan 1985), retimed by TOPP-RA where
 * rate limits bind (Pham and Pham 2018), clearing the colliders each goal
 * names. The middle joint bends to the side its `elbow` or `knee` asks, or the
 * side the entry pose bends to, and every search measures after the joint
 * limits apply. A goal beyond the limb climbs the `recourse` ladder (lower,
 * lean, turn, step), each tried in order; a lean is not claimed here but
 * listed in the part's `leans` for `AutoMovieMotionHumanAuthoring.act` to
 * solve once.
 */
export namespace AutoMovieMotionHumanReach {
  /**
   * An arm moved through its stages as one trajectory: goals reached and
   * held, strokes repeated, paths traced, then back to rest at `back`, or left
   * at the last stage when `back` is absent (a lift, a take).
   *
   * Refuses with `reach` (axis `stages[i].goal.target`) when a goal lies
   * beyond what the recourse allows, with `feasible` the reachable distance
   * range from the shoulder; with `parameter` (axis `stages`) for an empty
   * list or stages out of clock order.
   *
   * @param context The occurrence's context.
   * @param props The phases, the arm, the stages, the bend, the recourse and
   *   the instants.
   * @returns The part.
   */
  export function arm<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IArm<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanReach.arm", "L39", [context, props]);
  }

  /**
   * A leg moved through its stages (a kick, a step onto a rung, a knee to a
   * pad), planned as `arm` is, the knee bent as `knee` asks.
   *
   * Refuses as `arm` does, and with `base` (axis `side`) when that leg bears
   * the body's only support.
   *
   * @param context The occurrence's context.
   * @param props The phases, the leg, the stages, the bend and the instants.
   * @returns The part.
   */
  export function leg<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.ILeg<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanReach.leg", "L39", [context, props]);
  }

  /**
   * A strike: a goal met at a speed along `through` (a boundary velocity at
   * contact, Putnam 1993), followed through past the contact, the contact
   * event at the decisive instant.
   *
   * Refuses as `arm` does.
   *
   * @param context The occurrence's context.
   * @param props The phases, the limb, the goal, the speed, the direction, the
   *   follow-through and the instants.
   * @returns The part.
   */
  export function strike<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IStrike<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanReach.strike", "L39", [context, props]);
  }

  /**
   * A reach redirected to a new target at an instant: a minimum-jerk
   * submovement from the old target to the new added to the ongoing path on
   * the same clock (Flash and Henis 1991), a `reach`-stage modifier.
   *
   * @param context The occurrence's context.
   * @param props The phases, the limb, the new target, the instant and the time.
   * @returns The part.
   */
  export function redirect<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IRedirect<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanReach.redirect", "L39", [context, props]);
  }

  /**
   * How far a target is from a limb's reach at a second, before any posing:
   * the distance from the shoulder or hip, the reach within the margin, the
   * slack, and the lean or step that would close a negative slack.
   *
   * @param context The occurrence's context.
   * @param props The limb, the target, the second and the margin.
   * @returns The measurement.
   */
  export function measure(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IMeasure,
  ): IAutoMovieMotionHumanReach.IMeasured {
    return pendingAuthoringMember("AutoMovieMotionHumanReach.measure", "L39", [context, props]);
  }
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanIntercept } from "./internal/humanIntercept";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Meets a moving object with a hand, and absorbs its momentum after the
 * contact: a catch, a trap, a receive.
 *
 * Use `solve` to find where and when a hand can meet a thrown, kicked or struck
 * prop, then lay the act's phases so the contact falls on that second, close
 * the hand on the prop with `AutoMovieMotionHumanGrip.on` (`take`), and add
 * `give` after the contact. For a prop at rest, grip it directly; for a prop
 * handed over by another performer, use `AutoMovieMotionHumanCustody`.
 */
export namespace AutoMovieMotionHumanIntercept {
  /**
   * Where and when a hand meets a moving prop: the earliest second in the
   * window at which the prop's flight comes within the hand's reach in time, or
   * a second the law pins.
   *
   * A hand can meet the prop at a second when two things hold. First, the palm
   * reaches the prop's near surface with the elbow still bent at least the
   * defaults' `reach.margin` (30 degrees, Morrey et al. 1981), measured by
   * `AutoMovieMotionHumanReach.measure`, so the arm has room left to give.
   * Second, the aimed movement over the palm's travel from where it is at the
   * action's start fits in the seconds since the start, timed by Fitts's law
   * (Fitts 1954, in MacKenzie's Shannon form) at the performer's skill
   * (`AutoMovieMotionHumanVariation.accuracy`).
   *
   * The flight is the launch record of the prop that the throwing action named
   * by `anchor` publishes. It is read with this action's catching hands left
   * out of what the prop meets (the law's `catches`). The earliest meeting is
   * bracketed on a 1/240 s grid and closed by bisection to a microsecond. With
   * `at`, the meeting is that second or a refusal, never a nearby one. Of
   * several hands, the earliest wins, then the one with the most room to
   * spare.
   *
   * The result's `reach` and `width` are an aimed approach's distance and
   * target width (`IAutoMovieMotionHumanPhasesAimed`), and its `velocity` the
   * prop's at the meeting, which `give` absorbs. Its `defaults` and
   * `variations` are the values the solve read; `give` reports them.
   *
   * Variation: skill changes the aimed time, so a novice meets a fast ball
   * later along its path, or misses a meeting an expert makes. The seed changes
   * nothing, and a refusal never depends on it.
   *
   * Use it for a thrown, kicked or struck prop: it finds the meeting and
   * nothing else. The closure on the prop is `AutoMovieMotionHumanGrip.on` with
   * `take`, its `at` on this meeting's second. For a prop at rest, grip it
   * directly; for a prop handed over, use
   * `AutoMovieMotionHumanCustody.receive`.
   *
   * @param context The occurrence's context.
   * @param props The prop, the throwing action's anchor, the hands allowed
   *   (both when absent), the window in seconds since the action's start and
   *   the pinned second.
   * @returns The meeting.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a
   *   fixed, worn or self-moving prop, or one whose reader tracks no flights:
   *   intercept a thrown, kicked or struck prop in a performance that places
   *   its launches. `participant` (axis `anchor`) when the anchored action
   *   publishes no single launch of the prop: name the action that releases it.
   *   `reach` (axis `from`) when the launch carries the prop at no second of
   *   the window, or its path never comes within reach in time, with `feasible`
   *   the seconds at which a hand could meet it: widen the window to those
   *   seconds or stand on the prop's path. `reach` (axis `at`) when the pinned
   *   second is off the flight, or the prop then lies beyond every allowed
   *   hand's reach or too far to reach by then, with `feasible` as before: pin
   *   a second the reach can make, or stand closer.
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ISolve,
  ): IAutoMovieMotionHumanIntercept.IIntercept {
    if (props.beneath !== undefined)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanIntercept.solve with beneath",
        [context, props],
      );
    return humanIntercept.solve(context, props);
  }

  /**
   * The hands carried along the incoming velocity after the contact and back,
   * absorbing the prop's momentum: the "give" of a catch.
   *
   * From the meeting second each named hand's goal moves by the exact response
   * of a damped harmonic oscillator released from rest with the prop's velocity
   * (`AutoMovieEngineMotionOscillator`; Franklin, Powell and Workman 1998, ch.
   * 6), at the defaults `give.frequency` and `give.damping`. The starting rate
   * is the prop's speed, lowered so the farthest excursion stays within
   * `give.depth`, so a slow ball gives less. The motion is the same at every
   * sampling step. The held prop travels with the hand through its custody. The
   * weight falls to zero by `until`, over the response's 2 % settling time
   * (`AutoMovieEngineMotionOscillator.settling`; Ogata 2010, §5-3) or over the
   * whole window when that is shorter.
   *
   * The part is one `contact`-stage modifier on each named hand's arm, named
   * `intercept.give` with its hands and second, so it acts after every other
   * stage and moves the hands from where the grip holds them. It emits
   * `secured` where the excursion turns back, the moment the prop's momentum is
   * spent. It reports the three give defaults it read, and the meeting's own
   * defaults and skill ranges. Skill and seed change nothing in the give
   * itself.
   *
   * Use it after a catch or trap closed by `AutoMovieMotionHumanGrip.on`
   * (`take`) or a reach that placed the hand at the meeting. A bat or racket
   * that strikes the ball away gives nothing: use
   * `AutoMovieMotionHumanReach.strike`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hands, the meeting `solve` returned and the
   *   instant the give ends (the action's end when absent).
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `until`) when the
   *   give would end at or before the meeting: end it at an instant after the
   *   contact. `parameter` (axis `sides[i]`), at composition, when that hand
   *   holds no goal at the meeting, because no grip or reach placed it there:
   *   give only with the hands a grip or a reach places at the contact. Both
   *   refusals depend on the act's instants and goals alone, never on the
   *   seed.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.IGive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return humanIntercept.give(context, props);
  }

  /**
   * Take a moving prop out of its flight: the approach, the closure, the give
   * and the hold that follows.
   *
   * Use it after `solve`, with the phases laid so `at` falls on its second. Use
   * `AutoMovieMotionHumanGrip.on` for a prop at rest,
   * `AutoMovieMotionHumanCustody.receive` for a handed one and
   * `AutoMovieMotionHumanCustody.strike` to send it back.
   *
   * The hands open on the way, meet the prop at its velocity, close by `at` and
   * give along it as `give` does.
   *
   * Result: the catching arms and hands, the hold from `at`, and the events
   * `caught` at `at` and `secured` where the give turns back. It reports the
   * meeting's defaults and skill ranges and the give's defaults.
   *
   * Skill sets the approach's time and the hand's opening. The seed changes
   * nothing: the catch lies on the meeting's point.
   *
   * Modeled on MoveIt `AttachedBody` (`moveit_core/robot_state/src/attached_body.cpp`
   * at 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b).
   *
   * @param context The occurrence's context.
   * @param props The prop, the hands, the meeting and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) when `at` is
   *   not the meeting's second, with that second: lay the phases on it.
   *   `affordance` (axis `prop`) for a prop the hand cannot close on: use both
   *   hands. `channel` (axis `sides[i]`) for a hand already holding: free it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function take<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ITake<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanIntercept.take",
      [context, props],
    );
  }
}

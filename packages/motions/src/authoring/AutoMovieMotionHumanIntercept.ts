import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanIntercept,
} from "@automovie/interface";

import { humanIntercept } from "./internal/humanIntercept";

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
   * A hand can meet the prop at a second when the prop's near surface lies
   * within the arm's full length from the shoulder joint (upper arm, forearm
   * and the wrist-to-palm offset, plus half the prop's width to its centre),
   * and when the aimed movement from where the palm is at the action's start to
   * that surface fits in the seconds since the start (Fitts 1954, as the arm's
   * aimed timing reads it). The flight is the one the partner action launches
   * (`partner`), or the prop's latest launch by the window's close. It is read
   * with this action's catching hands left out of what the prop meets (the
   * law's `catches`). The earliest meeting is bracketed on a 1/240 s grid and
   * closed by bisection to a microsecond; with `at`, the meeting is that second
   * or a refusal, never a nearby one. Of several hands, the earliest wins, then
   * the one with the most room to spare.
   *
   * The result's `reach` and `width` are an aimed approach's distance and
   * target width (`IAutoMovieMotionHumanPhases.IAimed`), and its `velocity` the
   * prop's at the meeting, which `give` absorbs. Skill and seed change nothing
   * here: a meeting is geometry and the flight.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hands allowed (both when absent), the window in
   *   seconds since the action's start, the partner action's anchor and the
   *   pinned second.
   * @returns The meeting.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a
   *   fixed, worn or self-moving prop, or one whose reader tracks no flights;
   *   `participant` (axis `partner`) when the partner action publishes no
   *   single launch of the prop; `reach` (axis `to`) when no launch carries the
   *   prop by the window's close; `reach` (axis `from`) when the launch carries
   *   it at no second of the window, or its path never comes within reach in
   *   time, with `feasible` the seconds at which a hand could meet it; `reach`
   *   (axis `at`) when the pinned second is off the flight, or the prop then
   *   lies beyond every allowed hand's reach or too far to reach by then, with
   *   `feasible` as before.
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ISolve,
  ): IAutoMovieMotionHumanIntercept.IIntercept {
    return humanIntercept.solve(context, props);
  }

  /**
   * The hands carried along the incoming velocity after the contact and back,
   * absorbing the prop's momentum: the "give" of a catch.
   *
   * From the meeting second each named hand's goal moves by the exact response
   * of a damped harmonic oscillator released from rest with the prop's velocity
   * (`AutoMovieEngineMotionOscillator`), at the defaults `give.frequency` and
   * `give.damping`. The starting rate is the prop's speed, lowered so the
   * farthest excursion stays within `give.depth`, so a slow ball gives less.
   * The motion is the same at every sampling step. The held prop travels with
   * the hand through its custody. The weight falls to zero over the last tenth
   * of the window, by `until`.
   *
   * The part is one `contact`-stage modifier on each named hand's arm, named
   * `intercept.give` with its hands and second, so it acts after every other
   * stage and moves the hands from where the grip holds them. It emits
   * `secured` where the excursion turns back, the moment the prop's momentum is
   * spent, and reports the three defaults it read. Skill and seed change
   * nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hands, the meeting `solve` returned and the
   *   instant the give ends (the action's end when absent).
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `until`) when the
   *   give would end at or before the meeting; `parameter` (axis `sides[i]`),
   *   at composition, when that hand holds no goal at the meeting, because no
   *   grip or reach placed it there.
   */
  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.IGive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return humanIntercept.give(context, props);
  }
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanIntercept,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Meets a moving object with a hand, and absorbs its momentum after the
 * contact.
 *
 * The meeting is the earliest second in the window at which the object's path
 * enters the hand's reachable workspace at the movement time the reach needs,
 * located by bracketing and Brent's method. The give is the exact damped
 * oscillator under the incoming velocity (frequency `give.frequency`, damping
 * `give.damping`, depth within `give.depth`), the same at every sampling step.
 */
export namespace AutoMovieMotionHumanIntercept {
  /**
   * Where and when a hand meets a moving object.
   *
   * Refuses with `reach` (axis `from`) when the path never enters reach in
   * time, with `feasible` the seconds at which a reach could meet it.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hands allowed and the window.
   * @returns The meeting.
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ISolve,
  ): IAutoMovieMotionHumanIntercept.IIntercept {
    return pendingAuthoringMember("AutoMovieMotionHumanIntercept.solve", "L30", [context, props]);
  }

  /**
   * The hands carried along the incoming velocity and back after the
   * contact; a `contact`-stage modifier.
   *
   * @param context The occurrence's context.
   * @param props The phases, the hands, the meeting and the end.
   * @returns The part.
   */
  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.IGive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanIntercept.give", "L30", [context, props]);
  }
}

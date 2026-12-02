import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Bases of composed actions: the plan whose posture every unclaimed channel
 * keeps.
 *
 * Most actions happen on a body that otherwise stays as it is (a stance, a
 * seat, the posture the action was entered in), so their base is one posture
 * held for the action's duration with the supports it stands on. A held base
 * borrows its posture and returns that exact object on every read, including
 * later caller edits.
 */

/*
 * A base that holds one posture.
 * Parameter duration: Seconds; the composed action's clock lasts as long.
 * Parameter posture: The borrowed posture; every read returns this exact object
 * and observes later edits.
 * Parameter contacts: The supports it stands on, shares of the duration.
 * Returns: The plan.
 */
export function humanBaseStill(
  duration: number,
  posture: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanContactWindow[] = [],
): IAutoMovieMotionHumanActionPlan {
  return {
    end: duration,
    events: [],
    contacts: [...contacts],

    // One posture throughout: still over the whole plan.
    still: [0, duration],
    posture: (): IAutoMovieMotionHumanPosture => posture,
  };
}

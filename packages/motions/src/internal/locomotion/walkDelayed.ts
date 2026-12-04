import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { prepareWalkClockPosture } from "../../internal/walk-tempo/prepareWalkClockPosture";

/*
 * A stepping plan begun after a wait in its own first posture, as a follower
 * stands until it is time to set off.
 *
 * Its events and contact windows keep their seconds after the wait; a window
 * open from the plan's start stays open from the wait's start, so the feet that
 * stand at the start stand through the wait; and a `depart` event marks the
 * wait's end.
 * Parameter plan: The plan.
 * Parameter wait: Seconds waited before it begins; positive.
 * Returns: The plan with the wait before it.
 */
export function walkDelayed(
  plan: IAutoMovieMotionHumanActionPlan,
  wait: number,
): IAutoMovieMotionHumanActionPlan {
  const duration: number = wait + plan.end;
  function ratio(was: number): number {
    return (wait + was * plan.end) / duration;
  }
  return {
    ...plan,
    end: duration,
    events: [
      { name: "depart", time: wait },
      ...plan.events.map(
        (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
          ...e,
          time: wait + e.time,
        }),
      ),
    ],
    contacts: plan.contacts.map(
      (
        c: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...c,
        start: c.start <= 1e-12 ? 0 : ratio(c.start),
        end: ratio(c.end),
      }),
    ),
    // The contact is one of the events, moved with them.
    ...(plan.contact === undefined ? {} : { contact: plan.contact }),
    ...prepareWalkClockPosture(plan, (t) => Math.max(0, t - wait)),
  };
}

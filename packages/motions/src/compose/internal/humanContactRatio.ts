import type { IAutoMovieMotionEvent } from "@automovie/interface";

/*
 * A plan's decisive instant read as its own event: the plan names the event
 * (`IAutoMovieMotionHumanActionPlan.contact`), and its ratio and seconds are
 * that event's, the ratio times the plan's end, as every event's seconds and a
 * cut's length at it are, so the contact never has a second form that a cut
 * or an event can miss by a rounding.
 */
/*
 * The ratio of the plan at its contact.
 * Parameter plan: The plan.
 * Returns: The ratio, or `undefined` when the plan names no contact.
 * When the plan names a contact no event of it bears.
 */
export function humanContactRatio(plan: {
  /** The event at the decisive instant, none when absent. */
  contact?: string | undefined;
  /** The events. */
  events: readonly IAutoMovieMotionEvent[];
}): number | undefined {
  if (plan.contact === undefined) return undefined;
  const found: IAutoMovieMotionEvent | undefined = plan.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === plan.contact,
  );
  if (found === undefined)
    throw new Error(
      `The plan names its contact ${plan.contact}, which none of its events is`,
    );
  return found.ratio;
}

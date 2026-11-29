import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/*
 * A plan's decisive instant read as its own event: the plan names the event
 * (`IAutoMovieMotionHumanActionPlan.contact`), and its share and seconds are
 * that event's, the share times the duration, as every event's seconds and a
 * cut's length at it are, so the contact never has a second form that a cut
 * or an event can miss by a rounding.
 */
export namespace motionHumanContact {
  /*
   * The share of the plan's duration at its contact.
   * Parameter plan: The plan.
   * Returns: The share, or `undefined` when the plan names no contact.
   * When the plan names a contact no event of it bears.
   */
  export function share(
    plan: Pick<IAutoMovieMotionHumanActionPlan, OfPlan>,
  ): number | undefined {
    if (plan.contact === undefined) return undefined;
    const found: IAutoMovieMotionEvent | undefined = plan.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === plan.contact,
    );
    if (found === undefined)
      throw new Error(
        `The plan names its contact ${plan.contact}, which none of its events is`,
      );
    return found.share;
  }

  /*
   * Seconds from the plan's start to its contact: its event's share times the
   * duration.
   * Parameter plan: The plan.
   * Returns: Seconds, or `undefined` when the plan names no contact.
   * When the plan names a contact no event of it bears.
   */
  export function seconds(
    plan: Pick<IAutoMovieMotionHumanActionPlan, OfPlan | "duration">,
  ): number | undefined {
    const at: number | undefined = share(plan);
    return at === undefined ? undefined : at * plan.duration;
  }
}

/*
 * The alternatives of `OfPlan`'s site.
 */
type OfPlan = "contact" | "events";

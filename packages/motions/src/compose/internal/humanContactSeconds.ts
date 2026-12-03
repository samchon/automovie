import type { IAutoMovieMotionEvent } from "@automovie/interface";

/** Read the named decisive event in seconds from the action start. */
export function humanContactSeconds(plan: {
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
  return found.time;
}

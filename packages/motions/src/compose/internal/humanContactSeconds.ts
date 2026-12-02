import type { IAutoMovieMotionEvent } from "@automovie/interface";

import { humanContactRatio } from "./humanContactRatio";

/*
 * Seconds from the plan's start to its contact: its event's ratio times the
 * plan's end.
 * Parameter plan: The plan.
 * Returns: Seconds, or `undefined` when the plan names no contact.
 * When the plan names a contact no event of it bears.
 */
export function humanContactSeconds(plan: {
  /** The event at the decisive instant, none when absent. */
  contact?: string | undefined;
  /** The events. */
  events: readonly IAutoMovieMotionEvent[];
  /** The length, seconds. */
  end: number;
}): number | undefined {
  const ratio: number | undefined = humanContactRatio(plan);
  return ratio === undefined ? undefined : ratio * plan.end;
}

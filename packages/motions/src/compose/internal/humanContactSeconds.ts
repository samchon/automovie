import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

import { humanContactShare } from "./humanContactShare";

/*
 * Seconds from the plan's start to its contact: its event's share times the
 * duration.
 * Parameter plan: The plan.
 * Returns: Seconds, or `undefined` when the plan names no contact.
 * When the plan names a contact no event of it bears.
 */
export function humanContactSeconds(
  plan: Pick<IAutoMovieMotionHumanActionPlan, "contact" | "events" | "duration">,
): number | undefined {
  const ratio: number | undefined = humanContactShare(plan);
  return ratio === undefined ? undefined : ratio * plan.duration;
}

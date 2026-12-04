import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import type { IWalkTempoStrike } from "./IWalkTempoStrike";

/*
 * The heel strikes a plan names (`leftHeelStrike<n>`, `rightHeelStrike<n>`),
 * in time order.
 * Parameter plan: The stepping plan.
 * Returns: Its strikes.
 */
export function walkTempoStrikes(
  plan: Pick<IAutoMovieMotionHumanActionPlan, "end" | "events">,
): IWalkTempoStrike[] {
  return plan.events
    .filter((e: IAutoMovieMotionEvent): boolean =>
      /HeelStrike\d+$/.test(e.name),
    )
    .map(
      (e: IAutoMovieMotionEvent): IWalkTempoStrike => ({
        time: e.time,
        side: e.name.startsWith("left") ? "left" : "right",
      }),
    )
    .sort((a: IWalkTempoStrike, b: IWalkTempoStrike): number => a.time - b.time);
}

import type { IAutoMovieMotionHumanRangeExplicit } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuses explicit degrees that are unsourced, negative or past a limit.
 */
export function humanRangeChecked(
  amount: IAutoMovieMotionHumanRangeExplicit,
  most: number,
  what: string,
): void {
  if (amount.source.trim() === "")
    throw new Error("Explicit degrees state their source");
  AutoMovieMotionHumanRefusal.Bound.within(what, amount.degrees, 0, most, "degrees");
}

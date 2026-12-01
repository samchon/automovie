import type { IAutoMovieMotionHumanRange } from "@automovie/interface";

import { HUMAN_REACH_LEAN_LIMIT } from "./HUMAN_REACH_LEAN_LIMIT";
import { humanRangeAdmitAmount } from "./humanRangeAdmitAmount";
import { humanRangeShareOf } from "./humanRangeShareOf";
import { prepareHumanRangeChecked } from "./humanRangeChecked";

/*
 * The trunk's lean by an amount: a share of the reach's lean limit.
 * Parameter input: The amount, on any rung.
 * Returns: Degrees, not negative.
 * When explicit degrees are negative or past the limit, or an
 * explicit source is empty.
 */
export function humanRangeLean(input: IAutoMovieMotionHumanRange.Amount): number {
  const end: number = HUMAN_REACH_LEAN_LIMIT;
  const amount: IAutoMovieMotionHumanRange.IAmountSource = humanRangeAdmitAmount(input);
  if (amount.type !== "explicit") return humanRangeShareOf(amount) * end;
  prepareHumanRangeChecked(end, "the trunk's lean")(amount);
  return amount.degrees;
}

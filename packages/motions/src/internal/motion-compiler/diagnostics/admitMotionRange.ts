import type {
  IAutoMovieErrorRange,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { describeMotionFeasible } from "./describeMotionFeasible";
import { toMotionError } from "./toMotionError";

/**
 * Admit a number within an authored range's endpoint and step rules. An
 * endless range holds an infinity, and no range holds `NaN`.
 */
export function admitMotionRange(
  axis: string,
  value: number,
  feasible: IAutoMovieErrorRange,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const { minimum, maximum, open, whole }: IAutoMovieErrorRange = feasible;
  const excludesMinimum: boolean = open === "minimum" || open === "both";
  const excludesMaximum: boolean = open === "maximum" || open === "both";
  const above: boolean = minimum === null ||
    (excludesMinimum ? value > minimum : value >= minimum);
  const below: boolean = maximum === null ||
    (excludesMaximum ? value < maximum : value <= maximum);
  // Neither open end compares the value.
  if (!Number.isNaN(value) && above && below && (!whole ||
    Number.isInteger(value)))
    return { success: true, value };
  const accepted: string = describeMotionFeasible(feasible);
  return {
    success: false,
    value: null,
    errors: [toMotionError({
      kind: "parameter",
      axis,
      value,
      feasible,
      reason: `${value}${feasible.unit === "" ? "" : ` ${feasible.unit}`} is outside what ${axis} accepts`,
      fix: `set ${axis} to ${accepted}`,
    })],
  };
}

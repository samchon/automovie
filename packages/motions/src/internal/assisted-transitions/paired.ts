import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_CARRIED_COUPLING_OPEN } from "./HUMAN_CARRIED_COUPLING_OPEN";
import { HUMAN_CARRIED_COUPLING_PAIRED } from "./HUMAN_CARRIED_COUPLING_PAIRED";

/**
 * The other side's carry for a second helper, refused for a carry with none.
 */
export function paired(
  carry: IAutoMovieMotionHumanCarried.Carry,
  helper: string,
  axis: "with" | "beside",
): IAutoMovieMotionHumanCarried.Carry {
  const other: IAutoMovieMotionHumanCarried.Carry | undefined =
    HUMAN_CARRIED_COUPLING_PAIRED[carry];
  if (other === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: helper,
      feasible: {
        kind: "alternatives",
        values: [...HUMAN_CARRIED_COUPLING_OPEN],
      },
      reason: `a second helper takes the other side of a carry that has one, and the ${carry} has none`,
      fix: "choose a carry with another side, or no second helper",
    });
  return other;
}

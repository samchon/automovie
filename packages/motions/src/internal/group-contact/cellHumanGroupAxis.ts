import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { HUMAN_GROUP_WORLD_AXES } from "./HUMAN_GROUP_WORLD_AXES";
import type { HumanGroupCellAxis } from "./HumanGroupCellAxis";

/** Read the sole axis used by a cell's origin and polynomial. */
export function cellHumanGroupAxis(
  curve: IAutoMovieMotionHumanPreparedCurve,
  origins: readonly number[],
  cell: number,
): HumanGroupCellAxis {
  const stride: number = curve.degree + 1;
  let found: HumanGroupCellAxis = "neutral";
  for (const axis of HUMAN_GROUP_WORLD_AXES) {
    const first: number = (3 * cell + axis) * stride;
    if (
      origins[4 * cell + axis] === 0 &&
      curve.coefficients.slice(first, first + stride).every((value) => value === 0)
    )
      continue;
    if (found !== "neutral") return "mixed";
    found = axis;
  }
  return found;
}

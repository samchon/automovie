import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { prepareHumanFootPlacedHeight } from "./prepareHumanFootPlacedHeight";
import type { PrepareHumanFootHeightArticulatedPoint } from "./PrepareHumanFootHeightArticulatedPoint";

/**
 * Bind unchanged body/socket geometry once; each actual toe angle creates one
 * exact local offset and a height reader for that angle's placement trials.
 * Release the angle reader with its synchronous query and the fixed reader
 * with its swing/action. Neither reader retains a queried placement or
 * history.
 */
export function prepareHumanArticulatedFootHeight(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  point: PrepareHumanFootHeightArticulatedPoint,
): (toes: number) => (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  const offset = prepareHumanFootOffset(body, side, point);
  return (
    toes: number,
  ): ((foot: IAutoMovieMotionHumanFoot.IPlacement) => number) =>
    prepareHumanFootPlacedHeight(offset(toes));
}

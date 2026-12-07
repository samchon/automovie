import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanFingerActs } from "../../handling/AutoMovieMotionHumanFingerActs";
import { placePiece } from "./placePiece";

/**
 * Count one already pinched banknote or coin by placing it on a mark.
 */
export function fingerActsCountMoney(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IPiecePlacement>,
): IAutoMovieMotionHumanPrepared {
  return placePiece(context, "countMoney", "pieceLanded", "pieceCounted");
}

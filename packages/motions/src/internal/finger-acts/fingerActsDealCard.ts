import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanFingerActs } from "../../handling/AutoMovieMotionHumanFingerActs";
import { placePiece } from "./placePiece";

/**
 * Lay one already pinched playing card at its dealt position.
 */
export function fingerActsDealCard(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IPiecePlacement>,
): IAutoMovieMotionHumanPrepared {
  return placePiece(context, "dealCard", "cardLanded", "cardDealt");
}

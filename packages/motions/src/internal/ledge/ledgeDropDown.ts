import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanLadderTreeClimb } from "../../climbing/AutoMovieMotionHumanLadderTreeClimb";

/**
 * Release both hands from a ledge and descend vertically to level ground.
 */
export function ledgeDropDown(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanLadderTreeClimb.dropFromBranch(context);
}

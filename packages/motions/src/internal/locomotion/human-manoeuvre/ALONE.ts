import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

/**
 * The block of one member a stationed straight way is read on: its one slot
 * stands at the block's origin.
 */
export const ALONE: IAutoMovieMotionHumanFormation.IBlock = {
  layout: {
    kind: "line",
    ranks: 1,
    files: 1,
    spacing: { lateral: 1, depth: 1 },
  },
  count: 1,
};

import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/** The heading axes at the displayed shoulders' midpoint. */
export const CHEST_PASS_FRAME: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: { type: "place", name: "shoulder", side: "left" },
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/** The root-aligned heading axes centred between the displayed shoulders. */
export const BASKETBALL_SHOULDER_FRAME: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: { type: "place", name: "shoulder", side: "left" },
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

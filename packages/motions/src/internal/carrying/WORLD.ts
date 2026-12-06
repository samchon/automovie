import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { ORIGIN } from "../reference-frames/ORIGIN";

/** The world frame at its origin, unturned. */
export const WORLD: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: ORIGIN,
};

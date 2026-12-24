import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { weightPlace } from "../weightPlace";
import { skinDistance } from "./skinDistance";

/** A bar across the back of the shoulders, the palms ahead on it. */
export const BAR_ON_YOKE: IAutoMovieMotionFrameTarget = weightPlace({
  up: skinDistance("yoke"),
  // @todo Waits for a held path's `against`, which lays the bar's own surface on the skin.
  //   It then replaces the fifth of a hand's breadth that stands for the bar's radius.
  ahead: skinDistance("yoke", { handBreadth: -0.2 }),
  palms: { x: 0, y: 0, z: 1 },
});

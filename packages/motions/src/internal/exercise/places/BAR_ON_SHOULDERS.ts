import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { weightPlace } from "../weightPlace";
import { SHOULDER_PLACE } from "./SHOULDER_PLACE";

/** A bar across the front of the shoulders, the palms under it. */
export const BAR_ON_SHOULDERS: IAutoMovieMotionFrameTarget = weightPlace({
  up: { from: SHOULDER_PLACE, shares: { upperArmRadius: 0.4 } },
  ahead: { from: SHOULDER_PLACE, shares: { upperArmRadius: 1.6 } },
  palms: { x: 0, y: 1, z: 0.3 },
});

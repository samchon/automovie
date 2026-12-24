import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { weightPlace } from "../weightPlace";
import { SHOULDER_PLACE } from "./SHOULDER_PLACE";

/** A bar over the head on long arms, the palms up and ahead. */
export const BAR_OVERHEAD: IAutoMovieMotionFrameTarget = weightPlace({
  up: {
    from: SHOULDER_PLACE,
    shares: { upperArm: 0.97, forearm: 0.97, hand: 0.3 },
  },
  ahead: { from: SHOULDER_PLACE },
  palms: { x: 0, y: 0.7, z: 0.7 },
});

import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { weightPlace } from "../weightPlace";
import { skinDistance } from "./skinDistance";

/** An upright weight between the hands before the breastbone, the handles running down. */
export const BEFORE_CHEST: IAutoMovieMotionFrameTarget = weightPlace({
  up: skinDistance("sternum", { forearm: 0.1 }),
  ahead: skinDistance("sternum", { forearm: 0.45 }),
  palms: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: -1, z: 0 },
});

import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { weightPlace } from "../weightPlace";
import { PALMS_TOWARD_BODY } from "./PALMS_TOWARD_BODY";
import { armDistance } from "./armDistance";
import { skinDistance } from "./skinDistance";

/** A bar at long arms against the front of the thighs. */
export const BAR_AT_THIGHS: IAutoMovieMotionFrameTarget = weightPlace({
  up: armDistance(-0.97),
  ahead: skinDistance("thighFrontLeft", { handBreadth: 0.2 }),
  palms: PALMS_TOWARD_BODY,
});

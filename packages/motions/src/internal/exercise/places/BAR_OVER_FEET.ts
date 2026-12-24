import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { weightPlace } from "../weightPlace";
import { PALMS_TOWARD_BODY } from "./PALMS_TOWARD_BODY";
import { armDistance } from "./armDistance";
import { skinDistance } from "./skinDistance";

/** A bar at long arms over the middle of the feet. */
export const BAR_OVER_FEET: IAutoMovieMotionFrameTarget = weightPlace({
  up: armDistance(-0.97),
  ahead: skinDistance("footTopLeft"),
  palms: PALMS_TOWARD_BODY,
});

import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { SHOULDER_PLACE } from "./SHOULDER_PLACE";

/**
 * Midway between the shoulders and level, so that a weight at rest on it hangs plumb from
 * long arms, or stands over them, however the trunk tips.
 */
export const BETWEEN_SHOULDERS: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: SHOULDER_PLACE,
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

import type {
  IAutoMovieMotion,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import type { ISegmentCursor } from "./ISegmentCursor";
import { prepareInterpolateKeys } from "./prepareInterpolateKeys";
import { prepareMotionSample } from "./prepareMotionSample";
import { prepareReadMotion } from "./prepareReadMotion";

/**
 * Prepare caller-admitted clinical motion by seconds, using clamped or looping
 * clip time and the outgoing segment's easing. Ordered keyframes and valid
 * pose/easing data are validateMotion's premise. End samples shallowly share
 * frame data; interior samples interpolate joints, roots and expressions,
 * treating unauthored values as neutral. A caller-owned cursor makes
 * frame-ordered reads constant-time.
 */
export function prepareSampleMotion(
  motion: IAutoMovieMotion,
): (t: number, cursor?: ISegmentCursor) => IAutoMovieMotionSample {
  return prepareReadMotion(
    motion,
    prepareMotionSample(motion),
    prepareInterpolateKeys(motion),
  );
}

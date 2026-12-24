import type {
  IAutoMovieMotion,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import { prepareInterpolateKeys } from "../keyframes/motion-sampling/prepareInterpolateKeys";
import { prepareMotionSample } from "../keyframes/motion-sampling/prepareMotionSample";
import type { ISegmentCursor } from "./ISegmentCursor";
import { prepareReadMotion } from "./prepareReadMotion";

/**
 * Prepare caller-admitted clinical motion by seconds, using clamped or looping
 * clip time and the outgoing segment's easing. Ordered keyframes and valid
 * pose/easing data are validateMotion's premise. Samples at keys shallowly share
 * frame data. Between keys, interpolate joints, roots, compression and expressions,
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
    "snapshot",
  );
}

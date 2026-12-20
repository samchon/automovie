import type { AutoMovieMotionLoop } from "@automovie/interface";

import { prepareNativePlaybackTime } from "../motion-sampling/prepareNativePlaybackTime";

/** Bind source state for a native clip's unbounded playback. */
export function prepareNormalizeClipTime(
  duration: number,
  loop: AutoMovieMotionLoop,
): (t: number) => number {
  return prepareNativePlaybackTime({ duration, loop });
}

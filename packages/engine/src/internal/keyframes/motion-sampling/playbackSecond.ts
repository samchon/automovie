import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";

/** Project a playback read onto its source second, side and rate. */
export function playbackSecond(
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number | undefined,
): AutoMovieEngineMotionSampling.IPlaybackSecond {
  return { time, side, rate };
}

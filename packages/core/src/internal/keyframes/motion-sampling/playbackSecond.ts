import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { AutoMovieCoreMotionSampling } from "../../../motion/interpolation/AutoMovieCoreMotionSampling";

/** Project a playback read onto its source second, side and rate. */
export function playbackSecond(
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number | undefined,
): AutoMovieCoreMotionSampling.IPlaybackSecond {
  return { time, side, rate };
}

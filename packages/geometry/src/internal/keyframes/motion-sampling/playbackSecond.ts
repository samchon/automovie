import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { AutoMovieGeometryMotionSampling } from "../../../motion/interpolation/AutoMovieGeometryMotionSampling";

/** Project a playback read onto its source second, side and rate. */
export function playbackSecond(
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number | undefined,
): AutoMovieGeometryMotionSampling.IPlaybackSecond {
  return { time, side, rate };
}

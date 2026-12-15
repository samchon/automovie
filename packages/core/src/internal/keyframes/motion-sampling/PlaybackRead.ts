import type {
  AutoMovieCoreMotionSampling,
} from "../../../motion/interpolation/AutoMovieCoreMotionSampling";

/** Read a playback second at a parent second. */
export type PlaybackRead = (
  t: number,
) => AutoMovieCoreMotionSampling.IPlaybackSecond;

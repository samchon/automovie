import type {
  AutoMovieCoreMotionSampling,
} from "../../../motion/AutoMovieCoreMotionSampling";

/** Read a playback second at a parent second. */
export type PlaybackRead = (
  t: number,
) => AutoMovieCoreMotionSampling.IPlaybackSecond;

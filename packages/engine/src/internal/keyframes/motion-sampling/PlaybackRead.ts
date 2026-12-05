import type {
  AutoMovieEngineMotionSampling,
} from "../../../motion/AutoMovieEngineMotionSampling";

/** Read a playback second at a parent second. */
export type PlaybackRead = (
  t: number,
) => AutoMovieEngineMotionSampling.IPlaybackSecond;

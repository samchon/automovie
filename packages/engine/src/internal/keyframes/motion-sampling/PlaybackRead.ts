import type {
  AutoMovieEngineMotionSampling,
} from "../../../motion/AutoMovieEngineMotionSampling";

export type PlaybackRead = (
  t: number,
) => AutoMovieEngineMotionSampling.IPlaybackSecond;

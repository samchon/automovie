import type { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";

export type ClipReader = (t: number) => AutoMovieEngineMotionSampling.IPlaybackSecond;

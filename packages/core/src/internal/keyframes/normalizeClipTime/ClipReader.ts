import type { AutoMovieCoreMotionSampling } from "../../../motion/AutoMovieCoreMotionSampling";

export type ClipReader = (t: number) => AutoMovieCoreMotionSampling.IPlaybackSecond;

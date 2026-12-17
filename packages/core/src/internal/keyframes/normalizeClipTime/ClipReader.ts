import type { AutoMovieCoreMotionSampling } from "../../../motion/interpolation/AutoMovieCoreMotionSampling";

export type ClipReader = (
  t: number,
) => AutoMovieCoreMotionSampling.IPlaybackSecond;

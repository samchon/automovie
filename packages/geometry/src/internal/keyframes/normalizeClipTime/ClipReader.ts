import type { AutoMovieGeometryMotionSampling } from "../../../motion/interpolation/AutoMovieGeometryMotionSampling";

export type ClipReader = (
  t: number,
) => AutoMovieGeometryMotionSampling.IPlaybackSecond;

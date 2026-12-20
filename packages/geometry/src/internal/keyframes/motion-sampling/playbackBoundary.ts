import type { AutoMovieGeometryMotionSampling } from "../../../motion/interpolation/AutoMovieGeometryMotionSampling";
import type { IPlaybackBoundary } from "./IPlaybackBoundary";

/** The reads at a window boundary from its inward approach. */
export function playbackBoundary(
  inward: AutoMovieGeometryMotionSampling.IPlaybackSecond,
): IPlaybackBoundary {
  return {
    inward,
    both: { ...inward, rate: undefined },
    held: { ...inward, rate: 0 },
  };
}

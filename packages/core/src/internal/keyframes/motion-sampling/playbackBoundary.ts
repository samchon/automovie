import type { AutoMovieCoreMotionSampling } from "../../../motion/interpolation/AutoMovieCoreMotionSampling";
import type { IPlaybackBoundary } from "./IPlaybackBoundary";

/** The reads at a window boundary from its inward approach. */
export function playbackBoundary(
  inward: AutoMovieCoreMotionSampling.IPlaybackSecond,
): IPlaybackBoundary {
  return {
    inward,
    both: { ...inward, rate: undefined },
    held: { ...inward, rate: 0 },
  };
}

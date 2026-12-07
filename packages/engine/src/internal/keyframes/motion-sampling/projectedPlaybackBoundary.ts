import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { IPlaybackBoundary } from "./IPlaybackBoundary";
import type { PlaybackProjection } from "./PlaybackProjection";

/** Project a boundary's inward, two-sided and held reads. */
export function projectedPlaybackBoundary<T>(
  time: number,
  side: AutoMovieMotionSampleSide,
  rate: number,
  project: PlaybackProjection<T>,
): IPlaybackBoundary<T> {
  return {
    inward: project(time, side, rate),
    both: project(time, side, undefined),
    held: project(time, side, 0),
  };
}

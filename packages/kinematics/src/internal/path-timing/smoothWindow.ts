import type { ITimingTrack } from "./ITimingTrack";

/**
 * Seconds of the window over which a course is averaged to keep a limit of the change of
 * acceleration: the greatest step from braking to gain, over that limit.
 */
export function smoothWindow(tracks: readonly ITimingTrack[]): number {
  return tracks.reduce(
    (most: number, { gain, braking, jerk }: ITimingTrack): number => (jerk < Infinity
      ? Math.max(most, (gain + braking) / jerk)
      : most),
    0,
  );
}

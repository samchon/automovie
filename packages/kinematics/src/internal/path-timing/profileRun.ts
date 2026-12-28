import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRun } from "./ITimingRun";
import { mixProfiles } from "./mixProfiles";
import { profileSeconds } from "./profileSeconds";
import { refuseLongTime } from "./refuseLongTime";

/**
 * Every duration between the fastest and the slowest profile of a stretch.
 *
 * @param slow Slowest profile, or `null` for rest-to-rest runs whose `most` is unbounded
 *   and whose longer durations scale the fastest course directly.
 * @param exact Whether no course is faster than the fastest profile.
 * @param paint Writes a profile as pieces of the way's own parameter.
 * @param tolerance Time tolerance in seconds for mixing fast and slow profiles.
 */
export function profileRun(
  fast: ITimingProfile,
  slow: ITimingProfile | null,
  exact: boolean,
  paint: (profile: ITimingProfile) => IAutoMovieStagingResult<ITimingPieces>,
  tolerance: number = 1e-6,
): ITimingRun {
  const least: number = profileSeconds(fast);
  const most: number = slow === null ? Infinity : profileSeconds(slow);
  return {
    least,
    proven: exact ? least : 0,
    free: least,
    most: most < Infinity ? most : null,
    // A straight profile with a cruise is limited by speed even though it accelerates first.
    tight: (exact ? fast.reached.find((reach) => reach?.by === "speed") : null) ??
      fast.reached.find((reach): boolean => reach !== null) ?? null,
    draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> =>
      paint(
        duration <= least || slow === null
          ? fast
          : mixProfiles(fast, slow, duration, tolerance),
      ),
    refuse: (duration: number): IAutoMovieStagingResult<never> =>
      refuseLongTime(duration, most),
  };
}

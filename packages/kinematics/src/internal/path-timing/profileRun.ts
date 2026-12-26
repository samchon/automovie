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
 * @param exact Whether no course is faster than the fastest profile.
 * @param paint Writes a profile as pieces of the way's own parameter.
 */
export function profileRun(
  fast: ITimingProfile,
  slow: ITimingProfile,
  exact: boolean,
  paint: (profile: ITimingProfile) => IAutoMovieStagingResult<ITimingPieces>,
): ITimingRun {
  const least: number = profileSeconds(fast);
  const most: number = profileSeconds(slow);
  return {
    least,
    proven: exact ? least : 0,
    free: least,
    most: most < Infinity ? most : null,
    // A straight profile with a cruise is limited by speed even though it accelerates first.
    tight: (exact ? fast.reached.find((reach) => reach?.by === "speed") : null) ??
      fast.reached.find((reach): boolean => reach !== null) ?? null,
    draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> =>
      paint(duration <= least ? fast : mixProfiles(fast, slow, duration)),
    refuse: (duration: number): IAutoMovieStagingResult<never> =>
      refuseLongTime(duration, most),
  };
}

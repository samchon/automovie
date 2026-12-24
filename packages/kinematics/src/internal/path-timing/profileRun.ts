import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRun } from "./ITimingRun";
import { mixProfiles } from "./mixProfiles";
import { profileSeconds } from "./profileSeconds";
import { refusePath } from "./refusePath";

/**
 * Every duration between the fastest and the slowest profile of a stretch.
 *
 * @param paint Writes a profile as pieces of the way's own parameter.
 */
export function profileRun(
  fast: ITimingProfile,
  slow: ITimingProfile,
  paint: (profile: ITimingProfile) => IAutoMovieStagingResult<ITimingPieces>,
): ITimingRun {
  const least: number = profileSeconds(fast);
  const most: number = profileSeconds(slow);
  return {
    least,
    most: most < Infinity ? most : null,
    tight: fast.reached.find((reach): boolean => reach !== null) ?? null,
    draw: (duration: number): IAutoMovieStagingResult<ITimingPieces> =>
      paint(duration <= least ? fast : mixProfiles(fast, slow, duration)),
    refuse: (duration: number): IAutoMovieStagingResult<never> =>
      refusePath({
        kind: "missed",
        value: duration,
        expected: `At most ${Number(most.toPrecision(6))} s`,
        reason: `Between the speeds at its ends the way takes at most ${Number(most.toPrecision(6))} s within the limits, and ${Number(duration.toPrecision(6))} s are stated.`,
        fix: "State a shorter time, lower speeds at the ends or a rest on the way.",
      }),
  };
}

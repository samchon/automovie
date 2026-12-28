import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { constantSlope } from "./constantSlope";
import { isOneLength } from "./isOneLength";
import { jerkRun } from "./jerkRun";
import { lengthRun } from "./lengthRun";
import { profilePieces } from "./profilePieces";
import { smoothMoving } from "./smoothMoving";
import { smoothRest } from "./smoothRest";
import { straightLimits } from "./straightLimits";
import { straightRun } from "./straightRun";
import { sweepRun } from "./sweepRun";

/**
 * As fast as the limits allow, by the cheapest method that is exact for the curves: a
 * formula when none bends or when one length alone has limits, else the two sweeps. A
 * limit of the change of acceleration keeps the formula, and after the sweeps it asks for
 * a mean of their course.
 */
export function fastestRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
  tolerance: number = 1e-6,
): IAutoMovieStagingResult<ITimingRun> {
  const slopes: (number | null)[] = tracks.map(
    (track: ITimingTrack): number | null =>
      constantSlope(track, stretch.from, stretch.to),
  );
  const known: number[] = slopes.filter(
    (slope: number | null): slope is number => slope !== null,
  );
  if (known.length === tracks.length) {
    const limits: IStraightLimits = straightLimits(tracks, known);
    return limits.jerk < Infinity
      ? jerkRun(along, limits, stretch, (pieces) => ({
          success: true,
          value: pieces,
        }), tolerance)
      : straightRun(along, limits, stretch, (profile: ITimingProfile) => ({
          success: true,
          value: profilePieces(profile),
        }), tolerance);
  }
  if (isOneLength(tracks, stretch.from, stretch.to))
    return lengthRun(along, tracks, stretch, tolerance);
  if (tracks.every(({ jerk }: ITimingTrack): boolean => jerk === Infinity))
    return sweepRun(tracks, stretch, tolerance);
  return stretch.start === 0 && stretch.end === 0
    ? smoothRest(tracks, stretch)
    : smoothMoving(along, tracks, stretch);
}

import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { constantSlope } from "./constantSlope";
import { lengthRun } from "./lengthRun";
import { profilePieces } from "./profilePieces";
import { refusePath } from "./refusePath";
import { straightLimits } from "./straightLimits";
import { straightRun } from "./straightRun";
import { sweepRun } from "./sweepRun";

/**
 * As fast as the limits allow, by the cheapest method that is exact for the curves: a
 * formula when none bends or when one length alone has limits, else the two sweeps.
 */
export function fastestRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
  const slopes: (number | null)[] = tracks.map((track: ITimingTrack): number | null =>
    constantSlope(track, stretch.from, stretch.to));
  const known: number[] = slopes.filter((slope: number | null): slope is number => slope !== null);
  if (known.length === tracks.length)
    return straightRun(along, straightLimits(tracks, known), stretch, (profile: ITimingProfile) => ({
      success: true,
      value: profilePieces(profile),
    }));
  if (tracks.length === 1 && tracks[0].along) return lengthRun(along, tracks[0], stretch);
  const bent: ITimingTrack | undefined = tracks.find(({ along: length }: ITimingTrack): boolean => length);
  if (bent !== undefined)
    return refusePath({
      kind: "unsupported",
      value: bent.index,
      expected: "One place or attitude with limits, or numbers alone",
      reason: `The fastest pace of a place or attitude together with limits of other curves is not solved yet where one of them bends. Curve ${bent.index} is one.`,
      fix: "State an even or eased pace, or leave the limits to one of them.",
    });
  return sweepRun(tracks, stretch);
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ILengthTable } from "./ILengthTable";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { JERK_CLOSENESS } from "./JERK_CLOSENESS";
import { LENGTH_CLOSENESS } from "./LENGTH_CLOSENESS";
import { jerkRun } from "./jerkRun";
import { lengthPieces } from "./lengthPieces";
import { lengthTable } from "./lengthTable";
import { limitedSpans } from "./limitedSpans";
import { profilePieces } from "./profilePieces";
import { slopeAt } from "./slopeAt";
import { slopeRange } from "./slopeRange";
import { straightLimits } from "./straightLimits";
import { straightRun } from "./straightRun";

/**
 * The fastest pace of one length that alone has limits: a place, an attitude, or a number
 * that never turns back.
 *
 * Over its own length such a way is straight, so the least duration has a formula. The
 * limits are taken lower by what the written pieces may miss, and never lower than a
 * speed that is there at an end. From rest to rest that tells how much shorter the least
 * duration may be.
 */
export function lengthRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  given: ITimingTrack,
  { from, to, start, end }: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
  // A number that falls has the length of the one that rises as much.
  const falls: boolean = !given.along &&
    slopeRange(given, from, to).greatest < 0;
  const track: ITimingTrack = falls
    ? { ...given, cubics: given.cubics.map((one: number): number => -one) }
    : given;
  const table: ILengthTable = lengthTable(track, from, to);
  const last: number = table.lengths.length - 1;
  const begins: number = start * slopeAt(track, table.pieces[0], from)[0];
  const ends: number = end * slopeAt(track, table.pieces[last - 1], to)[0];
  const stated: IStraightLimits = straightLimits([track], [1]);
  const room: number = 1 + 2 * LENGTH_CLOSENESS;
  const limits: IStraightLimits = {
    ...stated,
    speed: Math.min(stated.speed, Math.max(begins, ends, stated.speed / room)),
    gain: stated.gain / room,
    braking: stated.braking / room,
    jerk: stated.jerk / (1 + 2 * JERK_CLOSENESS),
  };
  const stretch: ITimingStretch = {
    from: 0,
    to: table.lengths[last],
    start: begins,
    end: ends,
  };
  // The fastest course under the stated limits keeps the lower ones when its time is longer by this factor.
  const longer: number = Math.max(
    room,
    stated.jerk < Infinity
      ? AutoMovieGeometryMath.pow(1 + 2 * JERK_CLOSENESS, 1 / 3)
      : 1,
  );
  const bound = (
    run: IAutoMovieStagingResult<ITimingRun>,
  ): IAutoMovieStagingResult<ITimingRun> =>
    run.success
      ? {
          success: true,
          value: {
            ...run.value,
            proven: start === 0 && end === 0 ? run.value.least / longer : 0,
          },
        }
      : run;
  const write = (
    pieces: Pick<ITimingPieces, "times" | "coefficients">,
  ): ReturnType<typeof lengthPieces> =>
    lengthPieces(track, table, stated, pieces);
  if (stated.jerk < Infinity)
    return bound(jerkRun(along, limits, stretch, (
      course,
    ): IAutoMovieStagingResult<ITimingPieces> => {
      const pieces: ReturnType<typeof lengthPieces> = write(course);
      return pieces.success ? { success: true, value: { ...pieces.value, limited: limitedSpans(pieces.value, [track]) } } : pieces;
    }));
  return bound(
    straightRun(
      along,
      limits,
      stretch,
      (profile: ITimingProfile): IAutoMovieStagingResult<ITimingPieces> => {
        const course: ITimingPieces = profilePieces(profile);
        const pieces: ReturnType<typeof lengthPieces> = write(course);
        return pieces.success
          ? {
              success: true,
              value: { ...pieces.value, limited: course.limited },
            }
          : pieces;
      },
    ),
  );
}

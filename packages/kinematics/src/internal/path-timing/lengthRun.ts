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
import { firstSlope } from "./firstSlope";
import { jerkRun } from "./jerkRun";
import { lengthPieces } from "./lengthPieces";
import { lengthTable } from "./lengthTable";
import { profilePieces } from "./profilePieces";
import { straightLimits } from "./straightLimits";
import { straightRun } from "./straightRun";
import { trackPiece } from "./trackPiece";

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
  tracks: readonly ITimingTrack[],
  { from, to, start, end }: ITimingStretch,
  tolerance: number = 1e-6,
): IAutoMovieStagingResult<ITimingRun> {
  // A number that falls has the length of the one that rises as much.
  const given: ITimingTrack = tracks[0]!;
  const falls: boolean = !given.along &&
    firstSlope(given, trackPiece(given.knots, from), from) < 0;
  const track: ITimingTrack = falls
    ? { ...given, cubics: given.cubics.map((one: number): number => -one) }
    : given;
  const stated: IStraightLimits = straightLimits(
    tracks,
    tracks.map(() => 1),
  );
  const tableTolerance: number | undefined =
    stated.speed < Infinity && tolerance > 0
      ? 0.05 * tolerance * stated.speed
      : undefined;
  const table: ILengthTable = lengthTable(track, from, to, tableTolerance);
  const last: number = table.lengths.length - 1;
  const begins: number = start * firstSlope(track, table.pieces[0], from);
  const ends: number = end * firstSlope(track, table.pieces[last - 1], to);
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
    pieces: ITimingPieces,
  ): ReturnType<typeof lengthPieces> => {
    const drawn = lengthPieces(track, table, stated, pieces, tolerance);
    if (
      !drawn.success ||
      given.along ||
      from !== 0 ||
      to !== 1 ||
      start !== 0 ||
      end !== 0
    )
      return drawn;
    // Composing the fitted parameter with the same coordinate a second time can
    // amplify rounding into an acceleration spike on a short span. Keep its law.
    const origin: number = given.cubics[0]!;
    const direction: number = falls ? -1 : 1;
    return {
      success: true,
      value: {
        ...drawn.value,
        scalar: {
          track: given.index,
          curve: {
            kind: "scalar",
            width: 1,
            times: Float64Array.from(pieces.times),
            coefficients: Float64Array.from(pieces.coefficients, (
              value,
              index,
            ) =>
              (index % 4 === 0 ? origin : 0) + direction * value,
            ),
          },
        },
      },
    };
  };
  if (stated.jerk < Infinity)
    return bound(jerkRun(along, limits, stretch, write, tolerance));
  return bound(
    straightRun(
      along,
      limits,
      stretch,
      (profile: ITimingProfile): IAutoMovieStagingResult<ITimingPieces> =>
        write(profilePieces(profile)),
      tolerance,
    ),
  );
}

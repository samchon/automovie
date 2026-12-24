import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ILengthTable } from "./ILengthTable";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";
import type { ITimingRun } from "./ITimingRun";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { LENGTH_CLOSENESS } from "./LENGTH_CLOSENESS";
import { lengthPieces } from "./lengthPieces";
import { lengthTable } from "./lengthTable";
import { slopeAt } from "./slopeAt";
import { straightLimits } from "./straightLimits";
import { straightRun } from "./straightRun";

/**
 * The fastest pace of a place or an attitude that alone has limits.
 *
 * Over its own length such a way is straight, so the least duration has a formula. The
 * limits are taken lower by what the written pieces may miss, and never lower than a
 * speed that is there at an end.
 */
export function lengthRun(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  track: ITimingTrack,
  { from, to, start, end }: ITimingStretch,
): IAutoMovieStagingResult<ITimingRun> {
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
  };
  return straightRun(
    along,
    limits,
    { from: 0, to: table.lengths[last], start: begins, end: ends },
    (profile: ITimingProfile): IAutoMovieStagingResult<ITimingPieces> => lengthPieces(track, table, stated, profile),
  );
}

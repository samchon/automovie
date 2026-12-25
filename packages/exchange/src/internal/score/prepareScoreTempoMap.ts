import type { IAutoMovieDecodedScore } from "@automovie/interface";

import type { IScoreTempoMap } from "./IScoreTempoMap";

/**
 * Lay a score's tempo changes out as a map from tick to score seconds.
 *
 * Seconds follow `MetronomeMark.durationToSeconds` of `music21/tempo.py`
 * (BSD-3-Clause; github.com/cuthbertLab/music21, commit
 * 40e95ae567fe8b8e35317447dc74d5cdbb2fb83d): seconds per quarter times quarter
 * notes, the quarters being `tick / division`, accumulated tempo by tempo.
 *
 * @reference [music21](https://github.com/cuthbertLab/music21): the seconds of a
 * duration
 * @param division Ticks per quarter note.
 * @param changes The tempo changes in tick order; a later change at the same
 *   tick replaces an earlier one.
 * @returns The map, its reader of seconds at a tick (null before the first
 *   tempo), and the report of a missing tempo at tick 0, if any.
 */
export function prepareScoreTempoMap(
  division: number,
  changes: readonly { readonly tick: number; readonly secondsPerQuarter: number }[],
): IScoreTempoMap {
  const tempos: IAutoMovieDecodedScore.ITempo[] = [];
  for (const { tick, secondsPerQuarter } of changes) {
    const last: IAutoMovieDecodedScore.ITempo | undefined = tempos[tempos.length -
      1];
    if (last !== undefined && last.tick === tick) tempos.pop();
    const before: IAutoMovieDecodedScore.ITempo | undefined = tempos[tempos.length -
      1];
    tempos.push({
      tick,
      secondsPerQuarter,
      second:
        before === undefined
          ? 0
          : before.second + ((tick - before.tick) / division) * before.secondsPerQuarter,
    });
  }
  const missing: IAutoMovieDecodedScore.IUnsupported | null =
    tempos.length !== 0 && tempos[0]!.tick === 0
      ? null
      : {
          kind: "missingTempo",
          track: null,
          tick: 0,
          reason: tempos.length === 0
            ? "the file sets no tempo, so no note has seconds"
            : `the first tempo is set at tick ${tempos[0]!.tick}, so notes before it have no seconds`,
        };
  const seconds = (tick: number): number | null => {
    let low: number = 0;
    let high: number = tempos.length - 1;
    if (high < 0 || tempos[0]!.tick > tick) return null;
    while (low < high) {
      const mid: number = (low + high + 1) >> 1;
      if (tempos[mid]!.tick <= tick) low = mid;
      else high = mid - 1;
    }
    const tempo: IAutoMovieDecodedScore.ITempo = tempos[low]!;
    return tempo.second +
      ((tick -
      tempo.tick) /
      division) * tempo.secondsPerQuarter;
  };
  return { tempos, seconds, missing };
}

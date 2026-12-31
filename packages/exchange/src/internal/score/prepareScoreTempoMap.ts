import type { IAutoMovieDecodedScore } from "@automovie/interface";

import type { IScoreTempoMap } from "./IScoreTempoMap";

/**
 * Lay a score's tempo changes out as a map from tick to score seconds.
 *
 * Accumulates seconds per quarter note times `tick / division`, tempo by tempo.
 *
 * @reference [music21](https://github.com/cuthbertLab/music21): the seconds of a
 * duration
 * @param division Ticks per quarter note.
 * @param changes The tempo changes in tick order; a later change at the same
 *   tick replaces an earlier one.
 * @returns The map, readers of tempo and seconds at a tick (null before the first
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
  // The segment the last read found. A score is read in order, so the next read
  // is in it or in the one after; a rewind or a jump searches.
  let cursor: number = 0;
  const holds = (index: number, tick: number): boolean =>
    index < tempos.length &&
    tempos[index]!.tick <= tick &&
    (index + 1 === tempos.length || tempos[index + 1]!.tick > tick);
  const at = (tick: number): IAutoMovieDecodedScore.ITempo | null => {
    if (tempos.length === 0 || tempos[0]!.tick > tick) return null;
    if (holds(cursor, tick)) return tempos[cursor]!;
    if (holds(cursor + 1, tick)) return tempos[++cursor]!;
    let low: number = tempos[cursor]!.tick <= tick ? cursor : 0;
    let high: number = tempos[cursor]!.tick <= tick ? tempos.length - 1 : cursor;
    while (low < high) {
      const mid: number = (low + high + 1) >> 1;
      if (tempos[mid]!.tick <= tick) low = mid;
      else high = mid - 1;
    }
    cursor = low;
    return tempos[cursor]!;
  };
  const seconds = (tick: number): number | null => {
    const tempo: IAutoMovieDecodedScore.ITempo | null = at(tick);
    if (tempo === null) return null;
    return tempo.second +
      ((tick -
      tempo.tick) /
      division) * tempo.secondsPerQuarter;
  };
  return { tempos, at, seconds, missing };
}

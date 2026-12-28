import type { IAutoMovieDecodedScore } from "@automovie/interface";

import type { IScoreBar } from "./IScoreBar";
import { MAX_SCORE_BARS } from "./MAX_SCORE_BARS";

/**
 * Place the beats of a score's bars on ticks that divide a quarter note.
 *
 * Each bar beats from its start, a pickup bar from where a full bar would
 * start (`padding` earlier), as music21's `beatAndMeasureFromOffset` numbers a
 * pickup's beats from the end of a full bar; a beat outside the bar is not
 * placed, so a short last bar keeps only its own beats.
 *
 * @param division Ticks per quarter note.
 * @param bars The bars in tick order.
 * @param seconds Score seconds at a tick, or null before the first tempo.
 * @param report Told of a bar whose beats are not placed, and why.
 * @returns The beats in tick order.
 */
export function placeScoreBeats(
  division: number,
  bars: readonly IScoreBar[],
  seconds: (tick: number) => number | null,
  report: (bar: IScoreBar, reason: string) => void,
): IAutoMovieDecodedScore.IBeat[] {
  const beats: IAutoMovieDecodedScore.IBeat[] = [];
  bars.forEach((bar: IScoreBar, index: number): void => {
    if (bar.beats === null) return;
    if ("unit" in bar.beats) {
      const { unit, length } = bar.beats;
      const step: number = (unit * 4 * division) / bar.denominator;
      if (!Number.isSafeInteger(length) || length > 0xffff_ffff) {
        report(bar, `the meter of ${length * unit}/${bar.denominator} has too many beats to index`);
        return;
      }
      if (!Number.isInteger(step) || step <= 0) {
        report(bar, `a beat of ${length * unit}/${bar.denominator} is not a whole number of ${division} ticks per quarter note`);
        return;
      }
      const first: number = Math.ceil(bar.padding / step);
      const end: number = Math.min(length, Math.ceil((bar.length + bar.padding) / step));
      // A single bar may not generate more beats than a full score of 4/4 bars.
      if (end - first > 4 * MAX_SCORE_BARS) {
        report(bar, `the meter of ${length * unit}/${bar.denominator} exceeds the per-bar beat limit of ${4 * MAX_SCORE_BARS}`);
        return;
      }
      let tick: number = bar.tick - bar.padding + first * step;
      for (let k: number = first; k < end; ++k, tick += step)
        beats.push({ tick, second: seconds(tick), bar: index, beat: k + 1 });
      return;
    }
    const ticks: number[] = bar.beats.map(
      (count: number): number => (count * 4 * division) / bar.denominator,
    );
    if (ticks.some((tick: number): boolean => !Number.isInteger(tick))) {
      report(
        bar,
        `a beat of ${bar.beats.join("+")}/${bar.denominator} is not a whole number of ${division} ticks per quarter note`,
      );
      return;
    }
    let tick: number = bar.tick - bar.padding;
    ticks.forEach((length: number, k: number): void => {
      if (tick >= bar.tick && tick < bar.tick + bar.length)
        beats.push({ tick, second: seconds(tick), bar: index, beat: k + 1 });
      tick += length;
    });
  });
  return beats;
}

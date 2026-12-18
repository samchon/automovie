import type { IAutoMovieDecodedScore } from "@automovie/interface";

import type { IScoreBar } from "./IScoreBar";
import { partitionScoreBeats } from "./partitionScoreBeats";

/**
 * Place the beats of a score's bars on its tick grid.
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
    const lengths: number[] | null = partitionScoreBeats(bar.numerator, bar.denominator, bar.groups);
    if (lengths === null) {
      report(bar, `the beats of ${bar.numerator}/${bar.denominator} are not divided`);
      return;
    }
    const ticks: number[] = lengths.map((length: number): number => length * division);
    if (ticks.some((tick: number): boolean => !Number.isInteger(tick))) {
      report(bar, `a beat of ${bar.numerator}/${bar.denominator} is not a whole number of ${division} ticks per quarter note`);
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

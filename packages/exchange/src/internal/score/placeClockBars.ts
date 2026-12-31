import type { IAutoMovieDecodedScore } from "@automovie/interface";

import { roundoff } from "../roundoff";
import type { IScoreBar } from "./IScoreBar";
import type { IScoreMeter } from "./IScoreMeter";
import { MAX_SCORE_BARS } from "./MAX_SCORE_BARS";

/**
 * Place bars and beats on ticks that divide a second.
 *
 * Such a file has no quarter notes in its clock. A count lasts as long as the
 * tempo at its place says, and it falls on the nearest tick.
 *
 * @param rate Ticks per second.
 * @param tempos The tempo changes with their seconds, in order.
 * @param meters The meters with their ticks, in order.
 * @param last Tick at which the last bar ends.
 * @param report Told of a meter whose bars are not placed or are rounded.
 */
export function placeClockBars(
  rate: number,
  tempos: readonly IAutoMovieDecodedScore.ITempo[],
  meters: readonly (IScoreMeter & { readonly tick: number })[],
  last: number,
  report: (tick: number, reason: string) => void,
): { bars: IScoreBar[]; beats: IAutoMovieDecodedScore.IBeat[] } {
  const bars: IScoreBar[] = [];
  const beats: IAutoMovieDecodedScore.IBeat[] = [];
  meters.forEach((meter, i: number): void => {
    const until: number = meters[i + 1]?.tick ?? last;
    if (tempos.length === 0 || tempos[0]!.tick > meter.tick) {
      report(
        meter.tick,
        "no tempo is set at or before this meter, so its beats have no place",
      );
      return;
    }
    const origin: number = meter.tick / rate;
    let greatest: number = 0;
    let cursorIndex: number = tempos.length - 1;
    while (cursorIndex > 0 && tempos[cursorIndex]!.second > origin)
      --cursorIndex;
    let cursorSecond: number = origin;
    let cursorQuarters: number = 0;
    const place = (counts: number): { tick: number; second: number } => {
      const quarters: number = (counts * 4) / meter.denominator;
      while (cursorIndex + 1 < tempos.length) {
        const next: number = tempos[cursorIndex + 1]!.second;
        const held: number =
          (next - cursorSecond) / tempos[cursorIndex]!.secondsPerQuarter;
        if (quarters - cursorQuarters <= held) break;
        cursorQuarters += held;
        cursorSecond = next;
        ++cursorIndex;
      }
      const second: number =
        cursorSecond +
        (quarters - cursorQuarters) * tempos[cursorIndex]!.secondsPerQuarter;
      const exact: number = second * rate;
      const tick: number = Math.round(exact);
      const distance: number = Math.abs(exact - tick);
      // Each tempo on the way adds a quotient, a difference, a product and a sum.
      if (distance > roundoff(4 * tempos.length + 4, exact))
        greatest = Math.max(greatest, distance);
      return { tick, second };
    };
    let counts: number = 0;
    let start: number = meter.tick;
    while (start < until) {
      if (bars.length >= MAX_SCORE_BARS) {
        report(
          start,
          `bar count exceeded the limit of ${MAX_SCORE_BARS} bars; later bars were left out`,
        );
        return;
      }
      const bar: number = bars.length;
      let at: { tick: number; second: number } = place(counts);
      for (let k: number = 0; k < meter.beats.length; ++k) {
        const count: number = "unit" in meter.beats ? meter.beats.unit : meter.beats[k]!;
        if (at.tick < until) beats.push({ ...at, bar, beat: k + 1 });
        counts += count;
        at = place(counts);
      }
      if (at.tick <= start) {
        report(
          start,
          "a bar is shorter than one tick, so no more bars are placed",
        );
        return;
      }
      const end: number = Math.min(at.tick, until);
      bars.push({
        tick: start,
        length: end - start,
        name: null,
        beats: meter.beats,
        denominator: meter.denominator,
        padding: 0,
      });
      start = end;
    }
    if (greatest > 0)
      report(
        meter.tick,
        `the beats fall on the nearest tick, at most ${greatest} of one away`,
      );
  });
  return { bars, beats };
}

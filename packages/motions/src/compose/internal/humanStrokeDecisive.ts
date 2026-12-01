import type { IAutoMovieMotionHumanRepeat } from "@automovie/interface";
import type { IHumanStrokeClock } from "./IHumanStrokeClock";

/*
 * Each cycle's decisive instant, seconds: a strike's landing at the cycle's
 * end for a pivot, the turn for every other stroke.
 */
export function humanStrokeDecisive(
  stroke: IAutoMovieMotionHumanRepeat.IStroke,
  clock: IHumanStrokeClock,
): number[] {
  const landing: boolean = stroke.type === "pivot";
  return clock.amplitudes.map((_: number, n: number): number =>
    landing
      ? clock.bounds[n + 1]!
      : (clock.bounds[n]! + clock.bounds[n + 1]!) / 2,
  );
}

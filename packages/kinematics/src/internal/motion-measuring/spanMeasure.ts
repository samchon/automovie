import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import { compareSpan } from "./compareSpan";
import { halveMeasure } from "./halveMeasure";

/**
 * Bound a measure over an interval, or read it at one instant when both ends are equal.
 *
 * @param side From which side one instant is read. It says nothing for a longer interval.
 * @param shortest Seconds below which nothing is halved.
 */
export function spanMeasure(
  source: IMeasureSource,
  interval: IAutoMovieMotionInterval,
  side: AutoMovieCompilerSide,
  question: IMeasureQuestion | null,
  resolution: number,
  shortest: number,
): readonly IMeasureSpan[] {
  const { start, end } = interval;
  return start < end
    ? halveMeasure(source, interval, question, resolution, shortest)
    : [compareSpan(source, start, end, source.read(start, side), question)];
}

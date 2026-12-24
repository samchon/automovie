import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IEnclosed } from "./IEnclosed";
import type { IMeasureBound } from "./IMeasureBound";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";

/**
 * Compare the values of one span with the bounds of a question.
 *
 * A comparison counts only when it is true, so a number that is not finite answers
 * nothing.
 */
export function compareSpan(
  source: IMeasureSource,
  start: number,
  end: number,
  value: IMeasureRange | IMeasureOpen,
  question: IMeasureQuestion | null,
): IMeasureSpan {
  const interval = { start, end };
  if (value.type === "open" || question === null)
    return { interval, value, above: null, below: null, keeps: null };
  const less = (bound: IMeasureBound): IEnclosed => {
    const cubic: Float64Array = bound.from(start);
    const seconds: number = end - start;
    const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
      cubic,
      0,
      0,
      seconds,
    );
    const wide: readonly [number, number] = [
      value.least - range.greatest,
      value.most - range.least,
    ];
    const [least, most] = source.less && seconds > 0
      ? source.less(start, end, cubic)
      : wide;
    return {
      least,
      most,
      first: value.first - cubic[0]!,
      last: value.last - AutoMovieGeometryCubicPieceOperations.cubicValue(cubic, 0, seconds),
    };
  };
  const above: IEnclosed | null = question.least && less(question.least);
  const over: IEnclosed | null = question.most && less(question.most);
  const below: IEnclosed | null = over &&
    { least: -over.most, most: -over.least, first: -over.first, last: -over.last };
  const given: readonly IEnclosed[] = [above, below].filter(
    (one) => one !== null,
  );
  const { tolerance } = question;
  return {
    interval,
    value,
    above,
    below,
    keeps: given.some((one) => one.most < -tolerance)
      ? false
      : given.every((one) => one.least >= -tolerance)
        ? true
        : null,
  };
}

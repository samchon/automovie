import { AutoMovieGeometryBinary64Operations, AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IEnclosed } from "./IEnclosed";
import type { IMeasureBound } from "./IMeasureBound";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import { boundDifference } from "./boundDifference";

/**
 * Compare the values of one span with the bounds of a question.
 *
 * Values that were read are compared each at its own second. A comparison counts only when it is
 * true, so a number that is not finite answers nothing.
 */
export function compareSpan(
  source: IMeasureSource,
  start: number,
  end: number,
  value: IMeasureRange | IMeasureOpen,
  question: IMeasureQuestion | null,
): IMeasureSpan & { readonly deviation: number } {
  const interval = { start, end };
  const samples = value.type === "range" ? value.samples : null;
  if (value.type === "open" || question === null)
    return {
      interval, value, above: null, below: null, keeps: null,
      deviation: samples === null ? 0 : chordError(samples),
    };
  const { cubicRange, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const seconds: number = end - start;
  let deviation: number = 0;
  const rangeOver = (cubic: Float64Array): readonly [number, number] => {
    if (value.samples !== null) {
      const apart: readonly number[] = value.samples.map(
        ([second, one]) => one - cubicValue(cubic, 0, second - start),
      );
      deviation = Math.max(deviation, chordError(value.samples, apart));
      return [
        apart.reduce((a, b) => Math.min(a, b)),
        apart.reduce((a, b) => Math.max(a, b)),
      ];
    }
    if (source.less && seconds > 0) return source.less(start, end, cubic);
    const range = cubicRange(cubic, 0, 0, seconds);
    return [value.least - range.greatest, value.most - range.least];
  };
  let uncertain = false;
  const less = (bound: IMeasureBound, lower: boolean): IEnclosed => {
    const cubic: Float64Array = bound.from(start);
    if (value.offsets) {
      const apart: number[] = [];
      let least = Infinity;
      let most = -Infinity;
      const threshold = lower ? -question.tolerance : question.tolerance;
      for (const [index, [low, high]] of value.offsets.entries()) {
        const sample = value.samples?.[index];
        const one = sample ? sample[1] : value.first;
        const limit = sample ? cubicValue(cubic, 0, sample[0] - start) : cubic[0]!;
        let near = boundDifference(one, limit, low, false);
        let far = boundDifference(one, limit, high, true);
        // Even an exact gap can lose the tolerance decision on subtraction.
        // If only rounding straddles the threshold, keep the proven side.
        // An open bound or tolerance has no place on the binary grid.
        if (low === high && near < far && near <= threshold && threshold <= far &&
          [one, limit, low, threshold].every((part) => Math.abs(part) < Infinity)) {
          const grid = AutoMovieGeometryBinary64Operations.finiteBinary64Grid([one, limit, low, threshold]);
          const sign = grid[0]! - grid[1]! + grid[2]! - grid[3]!;
          if (sign < 0n) far = near;
          else if (sign > 0n) near = far;
          else {
            far = threshold;
            near = threshold;
          }
        }
        least = Math.min(least, near);
        most = Math.max(most, far);
        uncertain ||= lower === (question.tolerance >= 0)
          ? near < threshold && threshold <= far
          : near <= threshold && threshold < far;
        // Use the smallest witnessed violation at each end.
        apart.push(lower === (question.tolerance >= 0) ? far : near);
      }
      if (value.samples) deviation = Math.max(deviation, chordError(value.samples, apart));
      return { least, most, first: apart[0]!, last: apart.at(-1)! };
    }
    const [least, most] = rangeOver(cubic);
    return {
      least,
      most,
      first: value.first - cubic[0]!,
      last: value.last - cubicValue(cubic, 0, seconds),
    };
  };
  const above: IEnclosed | null = question.least && less(question.least, true);
  const over: IEnclosed | null = question.most && less(question.most, false);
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
    deviation,
    ...(uncertain ? { uncertain: true as const } : {}),
    keeps: given.some((one) => one.most < -tolerance)
      ? false
      : given.every((one) => one.least >= -tolerance)
        ? true
        : null,
  };
}

/** Largest observed departure from a chord through the two neighbouring samples, in measure units. */
function chordError(
  samples: NonNullable<IMeasureRange["samples"]>,
  differences?: readonly number[],
): number {
  let error: number = 0;
  for (let i: number = 1; i + 1 < samples.length; ++i) {
    const [start, a] = samples[i - 1]!;
    const [second, b] = samples[i]!;
    const [end, c] = samples[i + 1]!;
    const from: number = differences?.[i - 1] ?? a;
    const to: number = differences?.[i + 1] ?? c;
    const chord: number = from +
      (to -
      from) * ((second -
      start) /
      (end -
      start));
    error = Math.max(error, Math.abs((differences?.[i] ?? b) - chord));
  }
  return error;
}

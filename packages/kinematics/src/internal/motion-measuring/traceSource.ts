import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { scalarPieces } from "../motion-addition/scalarPieces";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";

/**
 * Write a measure over an interval as one curve.
 *
 * Between two cuts of the measure a cubic with its values and rates at both ends is compared with
 * it at the quarter points and each observed sample, and halved until it is near enough. Each span goes
 * on from the one before it, so a turn has no jump at half a turn. Where the measure itself jumps,
 * at a cut, the curve has another value on either side.
 *
 * @param rate Its first rate, or `null` where it has none. The rates then follow from the values.
 * @param interval A time that lasts.
 * @param tolerance How far the curve may lie from the measure at these places.
 * @param shortest Seconds below which nothing is halved.
 */
export function traceSource(
  source: IMeasureSource,
  rate: IMeasureSource | null,
  { start, end }: IAutoMovieMotionInterval,
  tolerance: number,
  shortest: number,
): ITraced {
  const { cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const pieces: IPiece[] = [];
  const open: { readonly interval: IAutoMovieMotionInterval; readonly missing: string }[] = [];
  let before: IMeasureRange | null = null;
  let error: number = 0;

  const rateAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): number | null => {
    const read: IMeasureRange | IMeasureOpen | undefined = rate?.read(
      second,
      side,
    );
    if (read === undefined || read.type === "open") return null;
    const value: number = side === "right" ? read.first : read.last;
    return value > -Infinity && value < Infinity ? value : null;
  };
  /** The values at both ends and between the quarters, with what the next span goes on from. */
  const walk = (
    from: number,
    to: number,
  ): {
    readonly values: readonly number[];
    readonly readings: readonly NonNullable<IMeasureRange["samples"]>[];
    readonly last: IMeasureRange;
  } | IMeasureOpen => {
    const values: number[] = [];
    const readings: NonNullable<IMeasureRange["samples"]>[] = [];
    let last: IMeasureRange | null = before;
    for (let quarter: number = 0; quarter < 4; ++quarter) {
      const range: IMeasureRange | IMeasureOpen = source.enclose(
        from + ((to - from) * quarter) / 4,
        quarter === 3 ? to : from + ((to - from) * (quarter + 1)) / 4,
        last,
      );
      if (range.type === "open") return range;
      if (range.samples !== null) readings.push(range.samples);
      if (quarter === 0) values.push(range.first);
      values.push(range.last);
      last = range;
    }
    return { values, readings, last: last! };
  };
  const visit = (
    from: number,
    to: number,
    fromRate: number | null | undefined,
    toRate: number | null | undefined,
  ): void => {
    const middle: number = from + (to - from) / 2;
    const divides: boolean = to - from > shortest &&
      middle > from &&
      middle < to;
    const walked: ReturnType<typeof walk> = walk(from, to);
    if ("type" in walked) {
      if (walked.halve && divides) {
        visit(from, middle, fromRate, undefined);
        visit(middle, to, undefined, toRate);
        return;
      }
      before = null;
      pieces.push({ start: from, cubic: null });
      open.push({
        interval: { start: from, end: to },
        missing: walked.missing,
      });
      return;
    }
    const { values, last } = walked;
    const seconds: number = to - from;
    const leaves: number | null =
      fromRate !== undefined ? fromRate : rateAt(from, "right");
    const comes: number | null =
      toRate !== undefined ? toRate : rateAt(to, "left");
    const cubic: Float64Array = cubicThrough(
      values[0]!,
      leaves ?? slopeAt(values, seconds),
      values[4]!,
      comes ?? -slopeAt([...values].reverse(), seconds),
      seconds,
    );
    let miss: number = Math.max(
      ...[1, 2, 3].map((quarter) => Math.abs(cubicValue(cubic, 0, (seconds * quarter) / 4) - values[quarter]!)),
    );
    for (const samples of walked.readings)
      for (const [second, value] of samples)
        miss = Math.max(miss, Math.abs(cubicValue(cubic, 0, second - from) - value));
    if (miss > tolerance && divides) {
      visit(from, middle, leaves, undefined);
      visit(middle, to, undefined, comes);
      return;
    }
    error = Math.max(error, miss);
    before = last;
    pieces.push({ start: from, cubic });
  };
  const borders: readonly number[] = [
    start,
    ...[...new Set(source.cuts)].filter((cut) => cut > start && cut < end).sort((
      a,
      b,
    ) => a - b),
    end,
  ];
  for (const [index, to] of borders.slice(1).entries())
    visit(borders[index]!, to, undefined, undefined);

  const first: Float64Array | null | undefined = pieces.find(
    ({ cubic }) => cubic !== null,
  )?.cubic;
  if (!first) return { curve: null, error, open };
  let value: number = first[0]!;
  const cubics: readonly number[] = pieces.flatMap(
    ({ start: from, cubic }, index): readonly number[] => {
      if (cubic === null) return [value, 0, 0, 0];
      value = cubicValue(cubic, 0, (pieces[index + 1]?.start ?? end) - from);
      return [...cubic];
    },
  );
  return {
    curve: scalarPieces([...pieces.map((one) => one.start), end], cubics),
    error,
    open,
  };
}

/** The curve of a measure, and what it lacks. */
interface ITraced {
  /** The curve over the whole interval, or `null` where the measure has no value at any second of it. */
  readonly curve: IAutoMovieStagedCurve | null;

  /** Greatest difference that was found, in the unit of the measure. */
  readonly error: number;

  /** Spans without a value. The curve keeps the last one there, or the first one that comes. */
  readonly open: readonly { readonly interval: IAutoMovieMotionInterval; readonly missing: string }[];
}

/** One piece from a second on. Without a cubic nothing is known there. */
interface IPiece {
  readonly start: number;
  readonly cubic: Float64Array | null;
}

/** The cubic with these values and rates at both ends of some seconds. */
function cubicThrough(
  from: number,
  leaves: number,
  to: number,
  comes: number,
  seconds: number,
): Float64Array {
  const mean: number = (to - from) / seconds;
  return Float64Array.of(
    from,
    leaves,
    (3 * mean - 2 * leaves - comes) / seconds,
    (leaves + comes - 2 * mean) / (seconds * seconds),
  );
}

/** The rate at the first of five values that lie evenly over some seconds: that of the one quartic through them. */
function slopeAt([a, b, c, d, e]: readonly number[], seconds: number): number {
  return (-25 * a! + 48 * b! - 36 * c! + 16 * d! - 3 * e!) / (3 * seconds);
}

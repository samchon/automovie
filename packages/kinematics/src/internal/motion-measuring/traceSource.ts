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
import { boundDifference, directedSum } from "./boundDifference";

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
    readonly readings: readonly IMeasureRange[];
    readonly last: IMeasureRange;
  } | IMeasureOpen => {
    const values: number[] = [];
    const readings: IMeasureRange[] = [];
    let last: IMeasureRange | null = before;
    for (let quarter: number = 0; quarter < 4; ++quarter) {
      const range: IMeasureRange | IMeasureOpen = source.enclose(
        from + ((to - from) * quarter) / 4,
        quarter === 3 ? to : from + ((to - from) * (quarter + 1)) / 4,
        last,
      );
      if (range.type === "open") return range;
      if (range.samples !== null) readings.push(range);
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
    const original = source.piece?.(from, to);
    if (original instanceof Float64Array) {
      pieces.push({ start: from, cubic: original });
      return;
    }
    const walked: ReturnType<typeof walk> = original ?? walk(from, to);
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
    let miss = 0;
    let refine = false;
    for (let quarter = 1; quarter < 4; ++quarter) {
      const fitted = cubicValue(cubic, 0, (seconds * quarter) / 4);
      miss = Math.max(miss, distance(fitted, values[quarter]!));
    }
    let enclosed = 0;
    for (const { samples, offsets } of walked.readings)
      for (const [index, [second, value]] of samples!.entries()) {
        const fitted = cubicValue(cubic, 0, second - from);
        miss = Math.max(miss, distance(fitted, value));
        const offset = offsets?.[index];
        if (offset) {
          const bound = Math.max(
            -boundDifference(value, fitted, offset[0], false),
            boundDifference(value, fitted, offset[1], true),
          );
          enclosed = Math.max(enclosed, bound);
          // A tighter fit can meet the remaining budget only if the
          // measurement itself leaves enough room at this observation.
          if (bound > tolerance && Math.max(-offset[0], offset[1]) <= tolerance)
            refine = true;
        }
      }
    if ((miss > tolerance || refine) && divides) {
      visit(from, middle, leaves, undefined);
      visit(middle, to, undefined, comes);
      return;
    }
    error = Math.max(error, miss, enclosed);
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

  const times: number[] = [];
  const cubics: number[] = [];
  let previous: number | undefined;
  for (let i = 0; i < pieces.length;) {
    const { start: from, cubic } = pieces[i]!;
    if (cubic !== null) {
      times.push(from);
      cubics.push(...cubic);
      ++i;
      previous = cubicValue(cubic, 0, (pieces[i]?.start ?? end) - from);
      continue;
    }
    // Several observations can describe one gap. Keep their findings but
    // choose the nearest known endpoint across the entire gap.
    while (i < pieces.length && pieces[i]!.cubic === null) ++i;
    const next: IPiece | undefined = pieces[i];
    if (previous === undefined && !next) return { curve: null, error, open };
    const after: number = next ? next.cubic![0]! : previous!;
    const until: number = next?.start ?? end;
    const middle: number = from + (until - from) / 2;
    times.push(from);
    if (
      previous !== undefined &&
      !Object.is(previous, after) &&
      middle > from &&
      middle < until
    ) {
      cubics.push(previous, 0, 0, 0);
      times.push(middle);
    }
    cubics.push(after, 0, 0, 0);
  }
  times.push(end);
  return {
    curve: scalarPieces(times, cubics),
    error,
    open,
  };
}

/** The curve of a measure, and what it lacks. */
interface ITraced {
  /** The curve over the whole interval, or `null` where the measure has no value at any second of it. */
  readonly curve: IAutoMovieStagedCurve | null;

  /** Upper bound on the greatest observed difference, in the unit of the measure. */
  readonly error: number;

  /** Spans without a value. The curve takes the nearest known value on each side of a gap. */
  readonly open: readonly { readonly interval: IAutoMovieMotionInterval; readonly missing: string }[];
}

/** One piece from a second on. Without a cubic nothing is known there. */
interface IPiece {
  readonly start: number;
  readonly cubic: Float64Array | null;
}

/** Round away from zero so a miss just above the tolerance remains a miss. */
function distance(a: number, b: number): number {
  return a >= b ? directedSum(a, -b, true) : directedSum(b, -a, true);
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
    ((leaves + comes - 2 * mean) / seconds) / seconds,
  );
}

/** The rate at the first of five values that lie evenly over some seconds: that of the one quartic through them. */
function slopeAt([a, b, c, d, e]: readonly number[], seconds: number): number {
  // Difference first so a large common translation cancels before weighting.
  return (25 * (b! - a!) - 23 * (c! - b!) + 13 * (d! - c!) - 3 * (e! - d!)) / (3 * seconds);
}

import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { PROOF_LIMITS } from "../curve-writing/PROOF_LIMITS";
import { speedRest } from "../curve-writing/speedRest";
import { curveVariation } from "../least-work/curveVariation";
import { scalarPieces } from "../motion-addition/scalarPieces";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITraceProof } from "./ITraceProof";
import { boundDifference } from "./boundDifference";
import { coversTrace } from "./coversTrace";
import { directedSum } from "./directedSum";

/**
 * Write a measure over an interval as one curve.
 *
 * Between two cuts of the measure a cubic with its values and rates at both ends is compared with
 * it at the quarter points and each observed sample, and halved until it is near enough. Each span goes
 * on from the one before it, so a turn has no jump at half a turn. Where the measure itself jumps,
 * at a cut, the curve has another value on either side.
 *
 * With a proof a span that is near enough at these places is halved too where the bound does not cover
 * what lies between them, a few times and only as long as a shorter one can have a better bound.
 *
 * @param rate Its first rate, or `null` where it has none. The rates then follow from the values.
 * @param interval A time that lasts.
 * @param tolerance How far the curve may lie from the measure.
 * @param shortest Seconds below which nothing is halved.
 * @param proof Bounds the measure between the readings, or `null` where nothing does. Absent, nobody asks for it.
 * @param recovery Refit an open span when the original measure disagrees away from the quarter grid.
 *   Observation alone leaves the sampled curve unchanged for comparison.
 */
export function traceSource(
  source: IMeasureSource,
  rate: IMeasureSource | null,
  { start, end }: IAutoMovieMotionInterval,
  tolerance: number,
  shortest: number,
  proof?: ITraceProof | null,
  recovery: "observe" | "refit" = "observe",
): ITraced {
  const { cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const pieces: IPiece[] = [];
  const open: { readonly interval: IAutoMovieMotionInterval; readonly missing: string }[] = [];
  let before: IMeasureRange | null = null;
  let error: number = 0;
  let unproved: IAutoMovieMotionInterval | null = null;
  let unmet: number = 0;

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
    readonly offsets: readonly number[];
    readonly last: IMeasureRange;
    readonly least: number;
    readonly most: number;
  } | IMeasureOpen => {
    const values: number[] = [];
    const readings: IMeasureRange[] = [];
    const offsets: number[] = [0];
    let last: IMeasureRange | null = before;
    let least = Infinity;
    let most = -Infinity;
    for (let quarter: number = 0; quarter < 4; ++quarter) {
      const start = from + ((to - from) * quarter) / 4;
      const end = quarter === 3 ? to : from + ((to - from) * (quarter + 1)) / 4;
      offsets.push(end - from);
      // Never read a zero-width quarter from the other side of a cut.
      if (start === end) {
        if (values.length) values.push(values.at(-1)!);
        continue;
      }
      const range: IMeasureRange | IMeasureOpen = source.enclose(start, end, last);
      if (range.type === "open") return range;
      least = range.by === "proof" ? Math.min(least, range.least) : -Infinity;
      most = range.by === "proof" ? Math.max(most, range.most) : Infinity;
      if (range.samples !== null) readings.push(range);
      while (values.length <= quarter) values.push(range.first);
      values.push(range.last);
      last = range;
    }
    return { values, readings, offsets, last: last!, least, most };
  };
  const visit = (
    from: number,
    to: number,
    fromRate: number | null | undefined,
    toRate: number | null | undefined,
    proving: number = 0,
    parent?: IPiece,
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
        visit(from, middle, fromRate, undefined, proving);
        visit(middle, to, undefined, toRate, proving);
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
    const { values, last, offsets: nodes } = walked;
    const seconds: number = to - from;
    const leaves: number | null =
      fromRate !== undefined ? fromRate : rateAt(from, "right");
    const comes: number | null =
      toRate !== undefined ? toRate : rateAt(to, "left");
    const cubic: Float64Array = cubicThrough(
      values[0]!,
      leaves ?? slopeAt(values, nodes, false),
      values[4]!,
      comes ?? slopeAt(values, nodes, true),
      seconds,
    );
    let refine = false;
    const [quarter1, quarter2, quarter3] = [1, 2, 3].map((quarter) =>
      distance(cubicValue(cubic, 0, nodes[quarter]!), values[quarter]!)) as [number, number, number];
    const terminal = distance(cubicValue(cubic, 0, seconds), values[4]!);
    let miss = Math.max(quarter1, quarter2, quarter3, terminal);
    let enclosed = 0;
    // A quarter that names no reading was read at its ends alone.
    const gap = Math.max(nodes[1]!, nodes[2]! - nodes[1]!, nodes[3]! - nodes[2]!, seconds - nodes[3]!);
    let widest = walked.readings.length === 4 ? 0 : gap;
    let seen = from;
    for (const { samples, offsets } of walked.readings)
      for (const [index, [second, value]] of samples!.entries()) {
        widest = Math.max(widest, second - seen);
        seen = second;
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
    if (proof !== undefined) {
      const greatest: Float64Array | null = proof && proof.rates(from, to);
      const off = (quarter: number): number => Math.max(quarter, enclosed);
      const isCovered: boolean = greatest !== null && coversTrace({
        cubic,
        seconds,
        nodes,
        gap,
        misses: [enclosed, off(quarter1), off(quarter2), off(quarter3), off(terminal)],
        seen: off(miss),
        widest,
        rated: leaves !== null && comes !== null,
        drifts: () => {
          const read: readonly (number | null)[] = [1, 2, 3].map((quarter) => {
            const known: number | null = rateAt(from + nodes[quarter]!, "right");
            return known === null ? null : distance(cubicRate(cubic, 0, nodes[quarter]!), known);
          });
          return read.includes(null) ? null : read as [number, number, number];
        },
        greatest,
        tolerance,
      });
      if (!isCovered && !coversRange(cubic, seconds, walked.least, walked.most, tolerance)) {
        // The odd eighths are new observations of the parent. If they
        // show a real miss, that split was needed even without the proof.
        // Count only consecutive splits with no measured improvement.
        if (parent?.cubic && [1, 3].some((quarter) => distance(
          cubicValue(parent.cubic!, 0, from - parent.start + nodes[quarter]!),
          values[quarter]!,
        ) > tolerance)) proving = 0;
        if (greatest !== null && divides && proving < PROOF_LIMITS.halvings && unmet < PROOF_LIMITS.unmet) {
          const current = { start: from, cubic };
          visit(from, middle, leaves, undefined, proving + 1, current);
          visit(middle, to, undefined, comes, proving + 1, current);
          return;
        }
        // Use the same incoming state as the first quarter. In particular a
        // turn must stay on its unwrapped branch. A match proves no interval.
        if (recovery === "refit" && divides) {
          const probe = from + seconds * (Math.SQRT2 / 4);
          if (probe > from && probe < to) {
            const observed = source.enclose(from, probe, before);
            if (observed.type === "range")
              miss = Math.max(miss, distance(cubicValue(cubic, 0, probe - from), observed.last));
            if (miss > tolerance) {
              visit(from, middle, leaves, undefined);
              visit(middle, to, undefined, comes);
              return;
            }
          }
        }
        if (greatest !== null) ++unmet;
        unproved = { start: unproved === null ? from : unproved.start, end: to };
      }
    }
    error = Math.max(error, miss, enclosed);
    before = last;
    pieces.push({ start: from, cubic });
  };
  const borders: readonly number[] = [
    start,
    ...[...new Set([...source.cuts, ...(proof?.knots ?? [])])].filter((cut) => cut > start && cut < end).sort((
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
    if (previous === undefined && !next) return { curve: null, error, open, unproved };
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
    unproved,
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

  /** From the first to the last span in which nothing proves the tolerance between the readings, or `null`. */
  readonly unproved: IAutoMovieMotionInterval | null;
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

/** A proved range and the travel from the first value enclose the whole error, even at a corner. */
function coversRange(cubic: Float64Array, seconds: number, least: number, most: number, tolerance: number): boolean {
  if (!Number.isFinite(least) || !Number.isFinite(most) || least > most) return false;
  const miss = Math.max(distance(cubic[0]!, least), distance(cubic[0]!, most));
  if (miss > tolerance) return false;
  const speed = curveVariation({ coefficients: cubic, seconds }, false)[1]!;
  return directedSum(miss, speedRest(speed, 2 * seconds), true) <= tolerance;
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

/** Estimate an endpoint rate from the polynomial through the distinct readings. */
function slopeAt(values: readonly number[], nodes: readonly number[], last: boolean): number {
  const seconds = nodes[4]!;
  if (nodes[1] === seconds / 4 && nodes[2] === seconds / 2 && nodes[3] === 3 * seconds / 4) {
    // Difference first so a large common translation cancels before weighting.
    const [a, b, c, d, e] = last ? [...values].reverse() : values;
    return (25 * (b! - a!) - 23 * (c! - b!) + 13 * (d! - c!) - 3 * (e! - d!)) / ((last ? -3 : 3) * seconds);
  }
  // Dividing the interpolant minus its endpoint value by the local time
  // leaves a polynomial through the secant slopes. Its value at zero is
  // the desired rate, including when only one distinct secant remains.
  const origin = last ? 4 : 0;
  const times: number[] = [];
  const rates: number[] = [];
  for (let i = 0; i < nodes.length; ++i) {
    const t = nodes[i]! - nodes[origin]!;
    if (t === 0 || t === times.at(-1)) continue;
    times.push(t);
    rates.push((values[i]! - values[origin]!) / t);
  }
  for (let width = 1; width < times.length; ++width)
    for (let i = 0; i + width < times.length; ++i)
      rates[i] = rates[i]! - times[i]! / (times[i + width]! - times[i]!) * (rates[i + 1]! - rates[i]!);
  return rates[0]!;
}

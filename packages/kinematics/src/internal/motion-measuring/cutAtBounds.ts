import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagingOutcomeUndecided } from "@automovie/interface";

import type { ICubicBoundary } from "./ICubicBoundary";
import type { ICubicOutside } from "./ICubicOutside";
import type { ICubicPassages } from "./ICubicPassages";
import type { IEnclosed } from "./IEnclosed";
import type { IMeasureQuestion } from "./IMeasureQuestion";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMeasureSpan } from "./IMeasureSpan";
import { compareSpan } from "./compareSpan";

/**
 * Classify the open components between roots before converting to absolute time.
 *
 * Round a failing component outwards. This keeps every passing component inside
 * its proof. A failure of a universal question needs just one readable violation.
 * When no such second survives, retain the local evidence and leave the bracket open.
 */
export function cutAtBounds(
  source: IMeasureSource,
  whole: IMeasureSpan,
  question: IMeasureQuestion,
  every: boolean = true,
  shortest: number = 0,
): readonly IMeasureSpan[] | null {
  const { passes } = source;
  if (passes === undefined) return null;
  const { start, end } = whole.interval;
  if (source.crossesPlane?.(start, end)) return null;
  const { tolerance } = question;
  const evidence = (
    side: "least" | "most",
    roots: AutoMovieGeometryExactPolynomialsOperations.IGridRoots,
  ): IAutoMovieStagingOutcomeUndecided.ILocal => ({
    start, duration: end - start, side,
    signs: [roots.atStart, roots.afterStart, roots.atEnd],
    crossings: roots.interior,
  });
  const outside: ICubicOutside[] = [];
  const hidden: ICubicBoundary[] = [];
  const crossings: ICubicBoundary[] = [];
  for (const side of ["least", "most"] as const) {
    const bound = question[side];
    if (!bound) continue;
    const direction: number = side === "least" ? 1 : -1;
    const piece: ICubicPassages | null = passes(start, end, bound.from(start), -direction * tolerance);
    if (!piece) return [{
      interval: whole.interval, keeps: null, above: null, below: null,
      value: {
        type: "open", halve: false, unresolved: true,
        missing: "The cubic difference exceeds the range of the motion clock or measure.",
      },
    }];
    let lower: number = start;
    let previous: AutoMovieGeometryExactPolynomialsOperations.IGridRoot | undefined;
    let localBegin: number = 0;
    let sign: number = piece.roots.afterStart * direction;
    for (const root of piece.roots.interior) {
      const absolute: AutoMovieGeometryExactPolynomialsOperations.IGridRoot = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(root, start);
      const upper: number = Math.min(end, absolute.end);
      const next: number = Math.max(start, absolute.start);
      if (!every) {
        const gap: ICubicBoundary = { lower: next, upper, piece, side };
        const changes: boolean = root.after * direction !== sign;
        if (next < upper && (
          root.count > 1 || (changes && upper - next > shortest) ||
          (!changes && (tolerance < 0 ? sign > 0 : sign < 0)) ||
          crossings.some((other) => other.lower < upper && other.upper > next)
        )) hidden.push(gap);
        crossings.push(gap);
      }
      if (sign < 0) outside.push({
        lower, upper, piece, side, previous, next: absolute, localBegin, localEnd: root.start,
      });
      // The two exterior signs say nothing about the signs between clustered roots.
      if (every && root.count > 1) outside.push({
        lower: next, upper, piece, side, previous: absolute, next: absolute,
        localBegin: root.end, localEnd: root.start,
      });
      sign = root.after * direction;
      lower = next;
      previous = absolute;
      localBegin = root.end;
    }
    if (sign < 0) outside.push({
      lower, upper: end, piece, side, previous, next: undefined, localBegin, localEnd: end - start,
    });
  }
  if (!every) {
    // An existential question can be true only between two crossings, even
    // when both readable ends are false. The same applies to a negated band.
    if (crossings.length === 0) {
      const missed: ICubicOutside | undefined = outside[0];
      if (!missed || whole.keeps !== true) return null;
      return [{ ...whole, keeps: null, local: evidence(missed.side, missed.piece.roots) }];
    }
    if (hidden.length === 0 && outside.length === 0 && whole.keeps === true) return null;
    const intervals: readonly number[] = [...new Set([
      start, ...crossings.flatMap(({ lower, upper }) => [lower, upper])
        .filter((at) => start < at && at < end), end,
    ])].sort((a, b) => a - b);
    return intervals.slice(1).map((to, index): IMeasureSpan => {
      const from: number = intervals[index]!;
      const span: IMeasureSpan = intervals.length === 2
        ? whole
        : pinEnds(compareSpan(source, from, to, source.enclose(from, to, null), question));
      const overlaps = ({ lower, upper }: ICubicBoundary): boolean => lower < to && upper > from;
      const missed: ICubicBoundary | undefined = outside.find(overlaps);
      // Re-evaluation of a translated polynomial can round a nonzero
      // difference to equality. Such a reading cannot certify the open strip.
      const gap: ICubicBoundary | undefined = hidden.find(overlaps) ??
        (span.keeps === true && !crossings.some(overlaps) ? missed : undefined);
      if (!gap) return span;
      const { piece, side } = gap;
      const local: IAutoMovieStagingOutcomeUndecided.ILocal = evidence(side, piece.roots);
      const turn = piece.turns().find((one) => one.start >= from - start && one.end <= to - start);
      const value: number | null = turn ? source.localValue?.(start, turn.start) ?? null : null;
      // A local extremum or its difference to the bound can overflow.
      if (turn === undefined || value === null || AutoMovieGeometryMath.overflowsBinary64(value))
        return { ...span, keeps: null, local };
      const difference: number = value - AutoMovieGeometryCubicPieceOperations.cubicValue(question[side]!.from(start), 0, turn.start);
      if (AutoMovieGeometryMath.overflowsBinary64(difference)) return { ...span, keeps: null, local };
      return {
        ...span, keeps: null,
        local: { ...local, extreme: [turn.start, difference, value] },
      };
    });
  }
  const cuts: readonly number[] = [...new Set([
    start,
    ...outside.flatMap(({ lower, upper }) => [lower, upper])
      .filter((t) => t > start && t < end),
    end,
  ])].sort((a, b) => a - b);
  return cuts.slice(1).map((to, index): IMeasureSpan => {
    const from: number = cuts[index]!;
    const span: IMeasureSpan = cuts.length === 2
      ? whole
      : pinEnds(compareSpan(source, from, to, source.enclose(from, to, null), question));
    const active: readonly ICubicOutside[] = outside.filter(({ lower, upper }) => lower < to && upper > from);
    if (!active.length) {
      // Only an artificial threshold cut may discard its rounding residue.
      // The played right and left readings at the two real ends still count.
      const first: number = from === start
        ? Math.max(0, -(span.above?.first ?? 0), -(span.below?.first ?? 0))
        : 0;
      const last: number = to === end
        ? Math.max(0, -(span.above?.last ?? 0), -(span.below?.last ?? 0))
        : 0;
      const reached: number = Math.max(first, last);
      if (reached > tolerance) {
        // The played endpoint difference can overflow.
        if (AutoMovieGeometryMath.overflowsBinary64(reached)) return {
          interval: span.interval, keeps: null, above: null, below: null,
          value: {
            type: "open", unresolved: true, halve: false,
            missing: "The endpoint difference exceeds the range of the measure.",
          },
        };
        return { ...span, keeps: false, worst: first >= last ? from : to, peak: reached };
      }
      return span.keeps === true ? span : {
        ...span, keeps: true,
        above: liftTo(span.above, -tolerance),
        below: liftTo(span.below, -tolerance),
      };
    }
    const unseen: IAutoMovieStagingOutcomeUndecided.ILocal[] = [];
    let peak: number = tolerance;
    let worst: number | undefined;
    for (const { piece, side, previous, next, localBegin, localEnd } of active) {
      const room: IEnclosed | null = side === "least" ? span.above : span.below;
      if (!room) return span;
      const direction: number = side === "least" ? -1 : 1;
      let witnessed = false;
      const take = (second: number, miss: number): void => {
        // A played difference can overflow before it can be reported.
        if (AutoMovieGeometryMath.overflowsBinary64(miss)) return;
        // A rounded outer endpoint may evaluate on the wrong side of a
        // threshold. Count a reading only inside the isolated component.
        if (previous ? second <= previous.start || second < previous.end
          : second === start && direction * piece.roots.atStart <= 0) return;
        if (next ? second >= next.end || second > next.start
          : second === end && direction * piece.roots.atEnd <= 0) return;
        if (miss > tolerance) witnessed = true;
        if (miss > peak || (miss === peak && worst !== undefined && second < worst)) {
          worst = second;
          peak = miss;
        }
      };
      take(from, -room.first);
      take(to, -room.last);
      let extreme: IAutoMovieStagingOutcomeUndecided.ILocal["extreme"];
      for (const turn of piece.turns()) {
        if (turn.end < from - start || turn.start > to - start) continue;
        const projected: AutoMovieGeometryExactPolynomialsOperations.IGridRoot = AutoMovieGeometryExactPolynomialsOperations.projectCubicRoot(turn, start);
        // Check both neighbours in time order. A tie belongs to the earlier
        // reading, including when adding the epoch rounds to the later one.
        for (const second of new Set([projected.start, projected.end])) {
          if (second <= from || second >= to) continue;
          const reading = source.read(second, "right");
          if (reading.type === "range")
            take(second, direction * (reading.first - question[side]!.from(second)[0]!));
        }
        if (witnessed) continue;
        for (const offset of new Set([turn.start, turn.end])) {
          if (offset < localBegin || offset > localEnd) continue;
          const value: number | null = source.localValue?.(start, offset) ?? null;
          // Evaluation and subtraction each have their own overflow.
          if (value === null || AutoMovieGeometryMath.overflowsBinary64(value)) continue;
          const difference: number = value - AutoMovieGeometryCubicPieceOperations.cubicValue(question[side]!.from(start), 0, offset);
          if (AutoMovieGeometryMath.overflowsBinary64(difference)) continue;
          if (extreme === undefined || direction * difference > direction * extreme[1])
            extreme = [offset, difference, value];
        }
      }
      if (!witnessed) unseen.push({
        ...evidence(side, piece.roots),
        ...(extreme === undefined ? {} : { extreme }),
      });
    }
    // Two bounds can fail on disjoint local components that project to
    // the very same absolute seconds. A witness settles only its own side.
    if (worst !== undefined)
      return { ...span, keeps: false, worst, peak, ...(unseen.length ? { hidden: unseen } : {}) };
    const [local, ...rest] = unseen;
    return { ...span, keeps: null, local: local!, ...(rest.length ? { hidden: rest } : {}) };
  });

  function pinEnds(span: IMeasureSpan): IMeasureSpan {
    if (span.value.type !== "range" || whole.value.type !== "range") return span;
    const atStart: boolean = span.interval.start === start;
    const atEnd: boolean = span.interval.end === end;
    if (!atStart && !atEnd) return span;
    const pinRange = (
      part: IEnclosed | null,
      full: IEnclosed | null,
    ): IEnclosed | null => {
      if (!part || !full) return part;
      const first: number = atStart ? full.first : part.first;
      const last: number = atEnd ? full.last : part.last;
      return {
        least: Math.min(part.least, first, last),
        most: Math.max(part.most, first, last),
        first,
        last,
      };
    };
    const first: number = atStart ? whole.value.first : span.value.first;
    const last: number = atEnd ? whole.value.last : span.value.last;
    const above: IEnclosed | null = pinRange(span.above, whole.above);
    const below: IEnclosed | null = pinRange(span.below, whole.below);
    const given: readonly IEnclosed[] = [above, below].filter(
      (one): one is IEnclosed => one !== null,
    );
    const keeps: boolean | null = given.length === 0
      ? span.keeps
      : given.some((one) => one.most < -tolerance)
        ? false
        : given.every((one) => one.least >= -tolerance)
          ? true
          : null;
    return {
      ...span,
      value: {
        ...span.value,
        least: Math.min(span.value.least, first, last),
        most: Math.max(span.value.most, first, last),
        first,
        last,
      },
      above,
      below,
      keeps,
    };
  }

  function liftTo(room: IEnclosed | null, floor: number): IEnclosed | null {
    return room && {
      least: Math.max(room.least, floor),
      most: Math.max(room.most, floor),
      first: Math.max(room.first, floor),
      last: Math.max(room.last, floor),
    };
  }
}

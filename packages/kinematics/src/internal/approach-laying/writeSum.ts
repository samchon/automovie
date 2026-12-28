import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";
import type { ICurveTerm } from "./ICurveTerm";
import { placeRunOut } from "./placeRunOut";
import { sumTerms } from "./sumTerms";

/**
 * Write a sum of terms as one curve of cubics, whose knots are those of all terms.
 *
 * The value of a piece is counted from the last anchor before it. A term that is over
 * there or has not begun then adds nothing, and a later piece keeps its numbers when an
 * earlier movement changes.
 *
 * A bend that a term has at an anchor is calculated from the begin and the length of that term and can
 * miss the anchor by rounding. Both name one instant, so the curve gets one knot there. A second knot
 * would leave a piece with a length of rounding, whose rates mean nothing.
 *
 * @param anchors Seconds in rising order at which the value is known, the begin first.
 * @param stop Seconds in which it comes to rest behind the last anchor, or `null` when the
 *   terms run on as they are.
 */
export function writeSum(
  kind: IAutoMovieStagedCurve["kind"],
  anchors: readonly { readonly second: number; readonly value: Float64Array }[],
  placed: readonly ICurveTerm[],
  stop: number | null,
): IAutoMovieStagedCurve {
  const terms: readonly ICurveTerm[] = joinBends(anchors, placed);
  const width = anchors[0]!.value.length as IAutoMovieStagedCurve["width"];
  const [start, last] = [anchors[0]!.second, anchors.at(-1)!.second];
  const knots: Set<number> = new Set([start, last]);
  for (const { times } of terms)
    for (const second of times)
      if (
      second > start &&
      (stop === null ||
      second < last)
    )
      knots.add(second);
  const times: number[] = [...knots].sort((a, b) => a - b);

  const coefficients: number[] = [];
  // A step with zero initial value contributes nothing before its first piece.
  // Keep the original addition order, including terms already running at the begin.
  const pending = terms.map((term, order) => ({
    order, term, begins: term.coefficients[0] === 0 ? term.times[0]! : -Infinity,
  })).sort((a, b) => a.begins - b.begins);
  // Index every term's own knots so non-bending live terms are carried forward without re-reading.
  const events: Map<number, { readonly term: ICurveTerm; readonly piece: number; readonly previous: number }[]> = new Map();
  for (const term of terms) {
    const own: Float64Array = term.times;
    const lastIndex: number = own.length - 1;
    let previous: number = -1;
    for (let index: number = 0; index <= lastIndex; ) {
      const second: number = own[index]!;
      let nextIndex: number = index + 1;
      while (nextIndex <= lastIndex && own[nextIndex] === second) ++nextIndex;
      const piece: number = nextIndex - 1;
      if (second > start && (stop === null || second < last)) {
        const list = events.get(second);
        const entry = { term, piece, previous };
        if (list === undefined) events.set(second, [entry]);
        else list.push(entry);
      }
      if (piece < lastIndex) previous = piece;
      index = nextIndex;
    }
  }

  let next: number = 0;
  let active: typeof pending = [];
  let live: ICurveTerm[] = [];
  let liveSet: Set<ICurveTerm> = new Set();
  const termsAt = (index: number): void => {
    const begin: number = anchors[index]!.second;
    const end: number = anchors[index + 1]?.second ?? Infinity;
    if (index > 0)
      active = active.filter(({ term }) => term.times.at(-1)! > begin);
    const old: number = next;
    while (next < pending.length && pending[next]!.begins < end)
      active.push(pending[next++]!);
    if (old !== next) active.sort((a, b) => a.order - b.order);
    live = active.map(({ term }) => term);
    liveSet = new Set(live);
  };
  termsAt(0);

  const part: Float64Array = new Float64Array(4);
  const poly: Float64Array = new Float64Array(4 * width);
  const now: Float64Array = new Float64Array(width);
  const resetAt = (
    second: number,
    from: Float64Array,
    before: Float64Array | null,
    termsList: readonly ICurveTerm[],
  ): void => {
    poly.fill(0);
    now.fill(0);
    for (const term of termsList) {
      if (second < term.times[0]! && term.coefficients[0] === 0) continue;
      const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
        term.times,
        second,
        "right",
      );
      if (spot.seconds === 0) {
        const offset: number = 4 * spot.piece;
        const own: Float64Array = term.coefficients;
        part[0] = own[offset]!;
        part[1] = own[offset + 1]!;
        part[2] = own[offset + 2]!;
        part[3] = own[offset + 3]!;
      } else {
        AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
          part,
          0,
          term.coefficients,
          4 * spot.piece,
          spot.seconds,
        );
      }
      for (let c: number = 0; c < width; ++c) {
        if (before !== null) now[c] = now[c]! + term.sizes[c]! * part[0]!;
        if (!spot.outside)
          for (let order: number = 1; order < 4; ++order)
            poly[4 * c + order] = poly[4 * c + order]! + term.sizes[c]! * part[order]!;
      }
    }
    for (let c: number = 0; c < width; ++c)
      poly[4 * c] = before === null ? from[c]! : from[c]! + (now[c]! - before[c]!);
  };

  let anchor: number = 0;
  let prevSecond: number = start;
  for (let i: number = 0; i + 1 < times.length; ++i) {
    const second: number = times[i]!;
    let reset: boolean = i === 0;
    while (anchor + 1 < anchors.length && anchors[anchor + 1]!.second <= second) {
      ++anchor;
      termsAt(anchor);
      reset = true;
    }
    if (reset) {
      const from = anchors[anchor]!;
      const before: Float64Array | null =
        from.second === second
          ? null
          : sumTerms(live, width, from.second, "right").values;
      resetAt(second, from.value, before, live);
    } else {
      const dt: number = second - prevSecond;
      for (let c: number = 0; c < width; ++c)
        AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
          poly,
          4 * c,
          poly,
          4 * c,
          dt,
        );
      const changed = events.get(second);
      if (changed !== undefined) {
        for (const { term, piece, previous } of changed) {
          if (!liveSet.has(term)) continue;
          const own: Float64Array = term.coefficients;
          const lastPiece: number = term.times.length - 1;
          let old0: number;
          let old1: number;
          let old2: number;
          let old3: number;
          if (previous < 0) {
            old0 = own[0]!;
            old1 = 0;
            old2 = 0;
            old3 = 0;
          } else {
            AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
              part,
              0,
              own,
              4 * previous,
              second - term.times[previous]!,
            );
            old0 = part[0]!;
            old1 = part[1]!;
            old2 = part[2]!;
            old3 = part[3]!;
          }
          const new0: number = piece === lastPiece ? old0 : own[4 * piece]!;
          const new1: number = piece === lastPiece ? 0 : own[4 * piece + 1]!;
          const new2: number = piece === lastPiece ? 0 : own[4 * piece + 2]!;
          const new3: number = piece === lastPiece ? 0 : own[4 * piece + 3]!;
          const d0: number = new0 - old0;
          const d1: number = new1 - old1;
          const d2: number = new2 - old2;
          const d3: number = new3 - old3;
          for (let c: number = 0; c < width; ++c) {
            const size: number = term.sizes[c]!;
            poly[4 * c] = poly[4 * c]! + size * d0;
            poly[4 * c + 1] = poly[4 * c + 1]! + size * d1;
            poly[4 * c + 2] = poly[4 * c + 2]! + size * d2;
            poly[4 * c + 3] = poly[4 * c + 3]! + size * d3;
          }
        }
      }
    }
    coefficients.push(...poly);
    prevSecond = second;
  }
  if (stop !== null && terms.some((term) => term.times.at(-1)! > last)) {
    const rest: ICurveTerm = placeRunOut(
      last,
      stop,
      sumTerms(terms, width, last, "left").rates,
    );
    times.push(rest.times[1]!, rest.times[2]!);
    const empty: Float64Array = new Float64Array(width);
    for (const second of rest.times.slice(0, 2)) {
      resetAt(second, anchors.at(-1)!.value, empty, [rest]);
      coefficients.push(...poly);
    }
  }
  return {
    kind,
    width,
    times: Float64Array.from(times),
    coefficients: Float64Array.from(coefficients),
  };
}

/** Give the bends of all terms that name one instant one second, that of an anchor where there is one. */
function joinBends(
  anchors: readonly { readonly second: number }[],
  terms: readonly ICurveTerm[],
): readonly ICurveTerm[] {
  const named: Map<number, number> = new Map();
  let next: number = 0;
  let bend: number | undefined;
  for (const second of terms.flatMap(({ times }) => [...times]).sort((a, b) => a - b)) {
    while (next < anchors.length && anchors[next]!.second < second) ++next;
    const instant: number | undefined = [anchors[next]?.second, anchors[next - 1]?.second, bend].find(
      (one) => one !== undefined && isOneSecond(one, second),
    );
    if (instant === undefined) bend = second;
    named.set(second, instant ?? second);
  }
  return terms.map((term) =>
    term.times.every((second) => named.get(second) === second)
      ? term
      : { ...term, times: term.times.map((second) => named.get(second)!) },
  );
}

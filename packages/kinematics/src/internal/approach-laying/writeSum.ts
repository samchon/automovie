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
  let anchor: number = 0;
  let known: Float64Array = sumTerms(terms, width, start, "right").values;
  // A step with zero initial value contributes nothing before its first piece.
  // Keep the original addition order, including terms already running at the begin.
  const pending = terms.map((term, order) => ({
    order, term, begins: term.coefficients[0] === 0 ? term.times[0]! : -Infinity,
  })).sort((a, b) => a.begins - b.begins);
  let next = 0;
  let active: typeof pending = [];
  const termsAt = (index: number): ICurveTerm[] => {
    const begin = anchors[index]!.second;
    const end = anchors[index + 1]?.second ?? Infinity;
    if (index > 0)
      active = active.filter(({ term }) => term.times.at(-1)! > begin);
    const old = next;
    while (next < pending.length && pending[next]!.begins < end)
      active.push(pending[next++]!);
    if (old !== next) active.sort((a, b) => a.order - b.order);
    return active.map(({ term }) => term);
  };
  let live = termsAt(0);
  const part: Float64Array = new Float64Array(4);
  const write = (
    second: number,
    from: Float64Array,
    before: Float64Array,
    live: readonly ICurveTerm[],
  ): void => {
    const piece: Float64Array = new Float64Array(4 * width);
    const now: Float64Array = new Float64Array(width);
    for (const term of live) {
      const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
        term.times,
        second,
        "right",
      );
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        part,
        0,
        term.coefficients,
        4 * spot.piece,
        spot.seconds,
      );
      for (let c: number = 0; c < width; ++c) {
        now[c] = now[c]! + term.sizes[c]! * part[0]!;
        if (!spot.outside)
          for (let order: number = 1; order < 4; ++order)
            piece[4 * c +
              order] =
              piece[4 * c +
              order]! + term.sizes[c]! * part[order]!;
      }
    }
    for (let c: number = 0; c < width; ++c)
      piece[4 *
      c] = from[c]! + (now[c]! -
      before[c]!);
    coefficients.push(...piece);
  };
  for (const second of times.slice(0, -1)) {
    while (anchor + 1 < anchors.length && anchors[anchor +
      1]!.second <= second) {
      ++anchor;
      live = termsAt(anchor);
      known = sumTerms(live, width, anchors[anchor]!.second, "right").values;
    }
    const from = anchors[anchor]!;
    write(second, from.value, known, live);
  }
  if (stop !== null && terms.some((term) => term.times.at(-1)! > last)) {
    const rest: ICurveTerm = placeRunOut(
      last,
      stop,
      sumTerms(terms, width, last, "left").rates,
    );
    times.push(rest.times[1]!, rest.times[2]!);
    for (const second of rest.times.slice(0, 2))
      write(second, anchors.at(-1)!.value, new Float64Array(width), [rest]);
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

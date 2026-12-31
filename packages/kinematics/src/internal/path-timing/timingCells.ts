import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ITimingCell } from "./ITimingCell";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingTrack } from "./ITimingTrack";
import { ROOT_CLOSENESS } from "./ROOT_CLOSENESS";
import { trackPiece } from "./trackPiece";
import { trackTurns } from "./trackTurns";

/**
 * Cut a timing where a track begins another piece or turns back.
 *
 * Both the timing pieces and the track turns are in rising order, so both lists
 * and the track knot cursor are walked in one linear pass and monotone cubic
 * crossings are solved by closed-form / safeguarded Newton.
 */
export function timingCells(
  { times, coefficients }: ITimingPieces,
  track: ITimingTrack,
): readonly ITimingCell[] {
  const { cubicRate }: typeof AutoMovieGeometryCubicPieceOperations =
    AutoMovieGeometryCubicPieceOperations;
  const turns: readonly number[] = trackTurns(track);
  const cells: ITimingCell[] = [];
  const knots: Float64Array = track.knots;
  const lastPart: number = knots.length - 2;
  let turnIndex: number = 0;
  let partIndex: number = 0;
  let knotLo: number = lastPart >= 0 ? knots[0]! : 0;
  let knotHi: number = lastPart >= 0 ? knots[1]! : 0;

  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const base: number = 4 * piece;
    const c0: number = coefficients[base]!;
    const c1: number = coefficients[base + 1]!;
    const c2: number = coefficients[base + 2]!;
    const c3: number = coefficients[base + 3]!;
    const length: number = times[piece + 1]! - times[piece]!;
    const span: number = length * (c1 + length * (c2 + length * c3));
    const end: number = c0 + span;

    while (turnIndex > 0 && turns[turnIndex - 1]! > c0) --turnIndex;
    while (turnIndex < turns.length && turns[turnIndex]! <= c0) ++turnIndex;

    const cuts: number[] = [0];
    const stopWidth: number = length * ROOT_CLOSENESS;
    let lo: number = 0;
    while (turnIndex < turns.length && turns[turnIndex]! < end) {
      const target: number = turns[turnIndex++]! - c0;
      const cut: number = solveTurnSecond(c1, c2, c3, target, span, lo, length, stopWidth);
      cuts.push(cut);
      lo = cut;
    }
    cuts.push(length);

    for (let i: number = 0; i < cuts.length - 1; ++i) {
      const from: number = cuts[i]!;
      const to: number = cuts[i + 1]!;
      if (to <= from) continue;
      const mid: number = (from + to) / 2;
      const place: number = c0 + mid * (c1 + mid * (c2 + mid * c3));
      if (place < knotLo) {
        partIndex = trackPiece(knots, place);
        knotLo = knots[partIndex]!;
        knotHi = knots[partIndex + 1]!;
      } else {
        while (partIndex < lastPart && knotHi <= place) {
          ++partIndex;
          knotLo = knotHi;
          knotHi = knots[partIndex + 1]!;
        }
      }
      cells.push({
        piece,
        part: partIndex,
        rises: track.along || cubicRate(track.cubics, 4 * partIndex, place - knotLo) >= 0,
        from,
        to,
      });
    }
  }
  return cells;
}

/** Solve `t * (c1 + t * (c2 + t * c3)) = target` on `[low, length]` within `stopWidth`. */
function solveTurnSecond(
  c1: number,
  c2: number,
  c3: number,
  target: number,
  span: number,
  low: number,
  length: number,
  stopWidth: number,
): number {
  if (c3 === 0 && c2 === 0)
    return c1 > 0 ? Math.min(length, Math.max(low, target / c1)) : low;
  if (c3 === 0 && c1 >= 0) {
    const disc: number = c1 * c1 + 4 * c2 * target;
    if (disc >= 0) {
      const root: number = (2 * target) / (c1 + Math.sqrt(disc));
      if (root >= low && root <= length) return root;
    }
  }
  let lo: number = low;
  let hi: number = length;
  let t: number = span > 0 ? (length * target) / span : (lo + hi) / 2;
  if (t <= lo || t >= hi) t = (lo + hi) / 2;
  // Newton steps can crawl along one side and leave the bracket open. Past their
  // cap only halving is left, so no open bracket is answered.
  for (let iter: number = 0; ; ++iter) {
    const value: number = t * (c1 + t * (c2 + t * c3)) - target;
    if (value === 0) return t;
    if (value < 0) lo = t;
    else hi = t;
    if (hi - lo <= stopWidth) return (lo + hi) / 2;
    const slope: number = iter < MAX_ITERATIONS ? c1 + t * (2 * c2 + 3 * c3 * t) : 0;
    if (slope > 0) {
      const step: number = value / slope;
      const next: number = t - step;
      if (Math.abs(step) <= stopWidth) {
        if (next >= lo && next <= hi) return next;
        return (lo + hi) / 2;
      }
      if (next > lo && next < hi) {
        t = next;
        continue;
      }
    }
    const mid: number = (lo + hi) / 2;
    if (mid === lo || mid === hi) return mid;
    t = mid;
  }
}

/** Newton steps of the crossing solver before only halving is left. */
const MAX_ITERATIONS = 32;

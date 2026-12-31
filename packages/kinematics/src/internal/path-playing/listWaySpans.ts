import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IWaySpan } from "./IWaySpan";

/**
 * Cut the seconds of a progress where it or the way that it passes changes its piece.
 *
 * A knot of the way is passed at a root of the progress. One that lies at the end of a
 * piece of the progress, such as a corner at which it rests, needs no root. Between two turns the
 * progress goes one way, so each knot there has one root.
 */
export function listWaySpans(
  way: IAutoMovieStagedCurve,
  progress: IAutoMovieStagedCurve,
): readonly IWaySpan[] {
  const spans: IWaySpan[] = [];
  const { times, coefficients } = progress;
  for (let pace: number = 0; pace < times.length - 1; ++pace) {
    if (coefficients[4 * pace + 2] === 0 && coefficients[4 * pace + 3] === 0) {
      crossLine(spans, way.times, progress, pace);
      continue;
    }
    const start: number = times[pace]!;
    const end: number = times[pace + 1]!;
    const length: number = end - start;
    const offset: number = 4 * pace;
    const turns: readonly number[] = [
      0,
      ...AutoMovieGeometryCubicPieceOperations.cubicTurns(coefficients, offset, 0, length),
      length,
    ];
    let from: number = start;
    let last: number = coefficients[offset]!;
    for (let turn: number = 1; turn < turns.length; ++turn) {
      const low: number = turns[turn - 1]!;
      const high: number = turns[turn]!;
      const first: number = last;
      last =
        AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, high);
      // At a turn on a knot, follow the departing side. A maximum touches
      // the left piece twice, whereas a stationary crossing changes sides.
      const reverse: boolean = last < first;
      let { piece }: ReturnType<typeof AutoMovieGeometryCubicPieceOperations.locateCurvePiece> =
        AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
          way.times,
          first,
          reverse ? "left" : "right",
        );
      for (;;) {
        const index: number = reverse ? piece : piece + 1;
        if (index === 0 || index === way.times.length - 1) break;
        const knot: number = way.times[index]!;
        if (reverse ? last >= knot : last <= knot) break;
        // Subtract before evaluating so a small change near a knot keeps its sign.
        const shift: number = coefficients[offset]! - knot;
        const root: number = passZero(
          coefficients[offset + 3]!,
          coefficients[offset + 2]!,
          coefficients[offset + 1]!,
          shift,
          low,
          high,
          reverse,
          // Rounding of a second of the whole clock.
          1e-15 * (times.at(-1)! - times[0]!),
        );
        append(piece, Math.min(end, start + root));
        piece += reverse ? -1 : 1;
      }
      append(piece, high === length ? end : Math.min(end, start + high));
    }

    function append(piece: number, to: number): void {
      if (from >= to) return;
      const previous: IWaySpan | undefined = spans.at(-1);
      if (previous?.pace === pace && previous.piece === piece)
        spans[spans.length - 1] = { ...previous, to };
      else spans.push({ pace, piece, from, to });
      from = to;
    }
  }
  return spans;
}

/**
 * Find where a cubic that rises, or falls in `reverse`, throughout an interval passes 0.
 *
 * Without a cubic term its rate there is the root of the discriminant with the known sign, so the
 * place is read directly, from the form that subtracts nothing. Any other one is searched.
 *
 * @reference [SciPy piecewise polynomial roots](https://github.com/scipy/scipy/blob/main/scipy/interpolate/_ppoly.pyx): the form of each quadratic root that avoids cancellation.
 */
function passZero(
  third: number,
  second: number,
  first: number,
  value: number,
  low: number,
  high: number,
  reverse: boolean,
  tolerance: number,
): number {
  if (third === 0) {
    // In fractions of the interval, both terms are lengths. Scaling
    // them together keeps even a very fast clock's discriminant in range.
    const linear = first * high;
    const quadratic = second * high * high;
    const scale = Math.max(Math.abs(linear), Math.abs(quadratic), Math.abs(value));
    if (scale === 0) return low;
    const a = quadratic / scale;
    const b = linear / scale;
    const c = value / scale;
    const size: number = Math.sqrt(Math.max(0, b * b - 4 * a * c));
    const rate: number = reverse ? -size : size;
    const at: number = b * rate >= 0 && b + rate !== 0
      ? (-2 * c) / (b + rate) * high
      : (rate - b) / (2 * a) * high;
    return Math.min(high, Math.max(low, at));
  }
  const read = (u: number): number => ((third * u +
    second) * u +
    first) * u +
    value;
  // An end whose value was lost in rounding is itself the place.
  if (reverse ? read(low) <= 0 : read(low) >= 0) return low;
  if (reverse ? read(high) >= 0 : read(high) <= 0) return high;
  const found = AutoMovieGeometryMath.bracketedRootSearch(
    read,
    low,
    high,
    tolerance,
  );
  return found.success ? found.value : found.value.at;
}

/**
 * Visit the pieces of a straight progress in travel order. A midpoint may
 * round to the next knot even when two different crossing times exist.
 *
 * @reference [SciPy piecewise polynomial roots](https://github.com/scipy/scipy/blob/main/scipy/interpolate/_ppoly.pyx#L699-L725) for direct inversion by polynomial degree.
 */
function crossLine(
  spans: IWaySpan[],
  knots: Float64Array,
  { times, coefficients }: IAutoMovieStagedCurve,
  pace: number,
): void {
  const start: number = times[pace]!;
  const end: number = times[pace + 1]!;
  const origin: number = coefficients[4 * pace]!;
  const rate: number = coefficients[4 * pace + 1]!;
  const direction: number = rate < 0 ? -1 : 1;
  let { piece } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
    knots,
    origin,
    rate < 0 ? "left" : "right",
  );
  let from: number = start;
  if (rate !== 0) {
    const last: number = origin + rate * (end - start);
    const next: number | undefined = coefficients[4 * (pace + 1)];
    for (;;) {
      const index: number = rate < 0 ? piece : piece + 1;
      if (index === 0 || index === knots.length - 1) break;
      const knot: number = knots[index]!;
      // A reset to the knot does not shorten the incoming line. Even a
      // small change of parameter can occupy much of a slow interval.
      if (knot === next && last === knot) break;
      const to: number = start + (knot - origin) / rate;
      if (to >= end) break;
      if (from < to) {
        spans.push({ pace, piece, from, to });
        from = to;
      }
      piece += direction;
    }
  }
  if (from < end) spans.push({ pace, piece, from, to: end });
}

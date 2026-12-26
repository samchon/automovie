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
 * piece of the progress, such as a corner at which it rests, needs no root.
 *
 * @reference [R. L. Burden and J. D. Faires, Numerical Analysis (Brooks/Cole, 9th ed., 2011), Ch. 2.1]: bracketed bisection on each monotone cubic segment between critical points.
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
      last = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, offset, high);
      // At a turn on a knot, follow the departing side. A maximum touches
      // the left piece twice, whereas a stationary crossing changes sides.
      const reverse: boolean = last < first;
      let { piece }: ReturnType<typeof AutoMovieGeometryCubicPieceOperations.locateCurvePiece> =
        AutoMovieGeometryCubicPieceOperations.locateCurvePiece(way.times, first, reverse ? "left" : "right");
      for (;;) {
        const index: number = reverse ? piece : piece + 1;
        if (index === 0 || index === way.times.length - 1) break;
        const knot: number = way.times[index]!;
        if (reverse ? last >= knot : last <= knot) break;
        // Subtract before evaluating so a small change near a knot keeps its sign.
        const shift: number = coefficients[offset]! - knot;
        const root: number = AutoMovieGeometryMath.bracketedBisection(
          (u: number): boolean => {
            const value: number = ((coefficients[offset + 3]! * u + coefficients[offset + 2]!) * u +
              coefficients[offset + 1]!) * u + shift;
            return reverse ? value > 0 : value < 0;
          },
          low,
          high,
          // Keep the original bisection width in seconds over the whole clock.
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
    knots, origin, rate < 0 ? "left" : "right",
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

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
    const length: number = times[pace + 1]! - times[pace]!;
    const at = (u: number): number => AutoMovieGeometryCubicPieceOperations.cubicValue(
      coefficients,
      4 * pace,
      u,
    );
    const cuts: number[] = [0, length];
    // Between two turns the progress goes one way, so it passes each knot once.
    const turns: readonly number[] = [
      0,
      ...AutoMovieGeometryCubicPieceOperations.cubicTurns(coefficients, 4 * pace, 0, length),
      length,
    ];
    for (let turn: number = 1; turn < turns.length; ++turn) {
      const [low, high] = [turns[turn - 1]!, turns[turn]!];
      const [first, last] = [at(low), at(high)];
      for (const knot of way.times.subarray(1, -1)) {
        if (
          Math.abs(first - knot) <= ROUNDING ||
          Math.abs(last - knot) <= ROUNDING ||
          first < knot === last < knot
        )
          continue;
        cuts.push(
          AutoMovieGeometryMath.bracketedBisection(
            (u) => at(u) < knot === first < knot,
            low,
            high,
            // ~4.5 binary64 ULPs (1e-15, dimensionless) scaled by total curve duration in seconds.
            1e-15 * (times.at(-1)! - times[0]!),
          ),
        );
      }
    }
    cuts.sort((a, b) => a - b);
    for (let cut: number = 1; cut < cuts.length; ++cut) {
      const [from, to] = [
        times[pace]! + cuts[cut - 1]!,
        times[pace]! + cuts[cut]!,
      ];
      if (to <= from) continue;
      const { piece } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
        way.times,
        at((cuts[cut - 1]! + cuts[cut]!) / 2),
        "right",
      );
      spans.push({ pace, piece, from, to });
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

/** Rounding of a progress, whose numbers lie between 0 and 1. */
const ROUNDING = 1e-12;

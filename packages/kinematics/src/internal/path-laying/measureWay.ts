import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryCurve,
  AutoMovieGeometryPolynomialRootsOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * The metres of a way from its begin at each of its knots.
 *
 * A single moving axis gives the exact distance between reversals. Otherwise
 * measure speed adaptively between component extrema. A small drift on another
 * axis must not hide the sharp change of speed near a reversal.
 *
 * @param tolerance Distance in metres, divided over the pieces for quadrature.
 */
export function measureWay(
  { times, coefficients }: IAutoMovieStagedCurve,
  tolerance: number,
): Float64Array {
  const metres: Float64Array = new Float64Array(times.length);
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const span = times[piece + 1]! - times[piece]!;
    const cuts = [0, span];
    const axes: number[] = [];
    let linear = true;
    for (let c = 0; c < 3; ++c) {
      const at = 4 * (3 * piece + c);
      const a = 3 * coefficients[at + 3]!;
      const b = 2 * coefficients[at + 2]!;
      const d = coefficients[at + 1]!;
      if (a === 0 && b === 0 && d === 0) continue;
      axes.push(at);
      if (a === 0 && b === 0) continue;
      linear = false;
      for (
        const root of
        AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(a, b, d)
      )
        if (0 < root && root < span) cuts.push(root);
    }
    if (linear) {
      let squared = 0;
      for (const at of axes) {
        const rate = coefficients[at + 1]!;
        squared += rate * rate;
      }
      metres[piece + 1] = metres[piece]! + span * Math.sqrt(squared);
      continue;
    }
    cuts.sort((a, b) => a - b);
    let length = metres[piece]!;
    const deviation = Math.max(Number.MIN_VALUE, 1000 * tolerance / (times.length - 1) / (cuts.length - 1));
    for (let i = 1; i < cuts.length; ++i) {
      const from = cuts[i - 1]!;
      const width = cuts[i]! - from;
      if (width === 0) continue;
      if (axes.length === 1) {
        const at = axes[0]!;
        const rate = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, at, from + width / 2);
        // The mean of a quadratic rate differs from its midpoint by rate'' * width^2 / 24.
        length += width * Math.abs(rate + coefficients[at + 3]! * width * width / 4);
        continue;
      }
      const start = 12 * piece;
      const scale = 1000 * width;
      const { cubicRate } = AutoMovieGeometryCubicPieceOperations;
      const measured = AutoMovieGeometryCurve.measureCurveLength64([{
        domain: { start: 0, end: 1 },
        derivative: (u) => {
          const at = from + width * u;
          return [
            scale * cubicRate(coefficients, start, at),
            scale * cubicRate(coefficients, start + 4, at),
            scale * cubicRate(coefficients, start + 8, at),
          ];
        },
      }], deviation);
      length += measured.lengthMm / 1000;
    }
    metres[piece + 1] = length;
  }
  return metres;
}

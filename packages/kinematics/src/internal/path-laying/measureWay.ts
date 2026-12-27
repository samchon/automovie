import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryPolynomialRootsOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { GAUSS_LEGENDRE_10 } from "../motion-path/geometry/GAUSS_LEGENDRE_10";

/**
 * The metres of a way from its begin at each of its knots.
 *
 * The length of a cubic has no closed form. It is summed over ten places of each piece,
 * exactly up to degree nineteen.
 */
export function measureWay(
  { times, coefficients }: IAutoMovieStagedCurve,
): Float64Array {
  const metres: Float64Array = new Float64Array(times.length);
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const span = times[piece + 1]! - times[piece]!;
    // At a reversal speed has a cusp. Every nonconstant component of
    // position has zero derivative there, so one quadratic suffices.
    const cuts = [0, span];
    for (let c = 0; c < 3; ++c) {
      const at = 4 * (3 * piece + c);
      const a = 3 * coefficients[at + 3]!;
      const b = 2 * coefficients[at + 2]!;
      const d = coefficients[at + 1]!;
      if (a === 0 && b === 0 && d === 0) continue;
      for (
        const root of
        AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(a, b, d)
      )
        if (0 < root && root < span) cuts.push(root);
      break;
    }
    cuts.sort((a, b) => a - b);
    let length = metres[piece]!;
    for (let i = 1; i < cuts.length; ++i) {
      const from = cuts[i - 1]!;
      const half = (cuts[i]! - from) / 2;
      let sum = 0;
      for (const [node, weight] of GAUSS_LEGENDRE_10) {
        let speed = 0;
        for (let c = 0; c < 3; ++c) {
          const rate = AutoMovieGeometryCubicPieceOperations.cubicRate(
            coefficients,
            4 * (3 * piece + c),
            from + half + half * node,
          );
          speed += rate * rate;
        }
        sum += weight * Math.sqrt(speed);
      }
      length += sum * half;
    }
    metres[piece + 1] = length;
  }
  return metres;
}

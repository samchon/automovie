import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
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
    const half: number = (times[piece + 1]! - times[piece]!) / 2;
    let sum: number = 0;
    for (const [node, weight] of GAUSS_LEGENDRE_10) {
      let speed: number = 0;
      for (let c: number = 0; c < 3; ++c) {
        const rate = AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 4 * (3 * piece + c), half + half * node);
        speed += rate * rate;
      }
      sum += weight * Math.sqrt(speed);
    }
    metres[piece + 1] = metres[piece]! + sum * half;
  }
  return metres;
}

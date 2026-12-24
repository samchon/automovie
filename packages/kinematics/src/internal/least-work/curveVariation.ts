import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveStretch } from "./ICurveStretch";

/**
 * Greatest length of one piece of a curve and of its first to fourth rate.
 *
 * Every component is bounded exactly from where it turns back. The length of all is the
 * root of their squared bounds, which is exact too where one component moves or all keep
 * their proportion. The fourth rate of a cubic is 0.
 */
export function curveVariation(
  { coefficients, seconds }: ICurveStretch,
): Float64Array {
  const squares: Float64Array = new Float64Array(5);
  for (let offset: number = 0; offset < coefficients.length; offset += 4) {
    for (const order of [0, 1, 2] as const) {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        offset,
        0,
        seconds,
        order,
      );
      squares[order]! += Math.max(least * least, greatest * greatest);
    }
    const third: number = 6 * coefficients[offset + 3]!;
    squares[3]! += third * third;
  }
  return squares.map(Math.sqrt);
}

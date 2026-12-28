import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { Bounds } from "./Bounds";

const ALL_ORDERS: readonly (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];

/**
 * Greatest sizes of some components of one piece of a curve and of its derivatives between two
 * places in it. Each is at most the length of the greatest sizes of the components.
 */
export function curveBounds(
  { width, coefficients }: IAutoMovieStagedCurve,
  piece: number,
  components: readonly number[],
  from: number,
  to: number,
  orders: readonly (0 | 1 | 2 | 3)[] = ALL_ORDERS,
): Bounds {
  const size = (read: (offset: number) => number): number =>
    Math.sqrt(
      components.reduce((sum, component) => {
        const one: number = read(4 * (width * piece + component));
        return sum + one * one;
      }, 0),
    );
  const greatest = (order: 0 | 1 | 2): number => size((offset) => {
    const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
      coefficients,
      offset,
      from,
      to,
      order,
    );
    return Math.max(-range.least, range.greatest);
  });
  return [
    orders.includes(0) ? greatest(0) : 0,
    orders.includes(1) ? greatest(1) : 0,
    orders.includes(2) ? greatest(2) : 0,
    orders.includes(3) ? size((offset) => 6 * coefficients[offset + 3]!) : 0,
    0,
  ];
}

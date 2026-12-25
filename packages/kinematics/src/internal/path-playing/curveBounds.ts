import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { Bounds } from "./Bounds";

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
    greatest(0),
    greatest(1),
    greatest(2),
    size((offset) => 6 * coefficients[offset + 3]!),
    0,
  ];
}

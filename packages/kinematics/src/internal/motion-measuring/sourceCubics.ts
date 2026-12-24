import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";

/**
 * A measure that is one cubic between two cuts, or a rate of it. Its range is exact.
 *
 * @param cubic The four coefficients from a second on, or why there are none.
 * @param left The value or rate as seen from the left of a second.
 */
export function sourceCubics(
  unit: AutoMovieStagingUnit,
  cuts: readonly number[],
  order: 0 | 1 | 2,
  cubic: (second: number) => Float64Array | IMeasureOpen,
  left: (second: number) => number | IMeasureOpen,
): IMeasureSource {
  const { cubicAcceleration, cubicRange, cubicRate, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const at = [cubicValue, cubicRate, cubicAcceleration][order]!;
  const range = (least: number, most: number, first: number, last: number) =>
    ({
      type: "range",
      least,
      most,
      first,
      last,
      by: "proof",
      samples: null,
      state: null,
    }) as const;
  return {
    unit,
    cuts,
    enclose: (start, end) => {
      const curve: Float64Array | IMeasureOpen = cubic(start);
      if (!(curve instanceof Float64Array)) return curve;
      const { least, greatest } = cubicRange(curve, 0, 0, end - start, order);
      return range(least, greatest, at(curve, 0, 0), at(curve, 0, end - start));
    },
    read: (second, side) => {
      const value: Float64Array | number | IMeasureOpen = side === "right" ? cubic(second) : left(second);
      if (typeof value === "number") return range(value, value, value, value);
      if (!(value instanceof Float64Array)) return value;
      const one: number = at(value, 0, 0);
      return range(one, one, one, one);
    },
    less: (start, end, bound) => {
      const curve: Float64Array | IMeasureOpen = cubic(start);
      if (!(curve instanceof Float64Array)) return [-Infinity, Infinity];
      const own: Float64Array =
        order === 0
          ? curve
          : order === 1
            ? Float64Array.of(curve[1]!, 2 * curve[2]!, 3 * curve[3]!, 0)
            : Float64Array.of(2 * curve[2]!, 6 * curve[3]!, 0, 0);
      const { least, greatest } = cubicRange(own.map((value, index) => value - bound[index]!), 0, 0, end - start);
      return [least, greatest];
    },
  };
}

import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieStagingUnit } from "@automovie/interface";

import { cubicDerivative } from "../least-work/cubicDerivative";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import { prepareCubicPassages } from "./prepareCubicPassages";

/**
 * A measure that is one cubic between two cuts, or a rate of it. Its range is exact.
 *
 * @param cubic The four coefficients from a second on, or why there are none.
 * @param left The value or rate as seen from the left of a second.
 * @param known Raw extrema of this piece before subtracting any bound.
 */
export function sourceCubics(
  unit: AutoMovieStagingUnit,
  cuts: readonly number[],
  order: 0 | 1 | 2,
  cubic: (second: number, until?: number) => Float64Array | IMeasureOpen,
  left: (second: number) => number | IMeasureOpen,
  known?: (
    curve: Float64Array,
    start: number,
    seconds: number,
  ) => ReturnType<typeof AutoMovieGeometryCubicPieceOperations.cubicRange> | undefined,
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
  const apart = (curve: Float64Array, bound: Float64Array): Float64Array =>
    cubicDerivative(curve, order).map((value, index) => value - bound[index]!);
  return {
    unit,
    cuts,
    piece: (start, end) => {
      const curve = cubic(start, end);
      return curve instanceof Float64Array && order !== 0 ? cubicDerivative(curve, order) : curve;
    },
    localValue: (start: number, offset: number): number | null => {
      const curve: Float64Array | IMeasureOpen = cubic(start);
      return curve instanceof Float64Array ? at(curve, 0, offset) : null;
    },
    enclose: (start, end) => {
      const curve: Float64Array | IMeasureOpen = cubic(start, end);
      if (!(curve instanceof Float64Array)) return curve;
      const { least, greatest } = known?.(curve, start, end - start) ??
        cubicRange(curve, 0, 0, end - start, order);
      return range(least, greatest, at(curve, 0, 0), at(curve, 0, end - start));
    },
    read: (second, side) => {
      const value: Float64Array | number | IMeasureOpen = side === "right"
        ? cubic(second)
        : left(second);
      if (typeof value === "number") return range(value, value, value, value);
      if (!(value instanceof Float64Array)) return value;
      const one: number = at(value, 0, 0);
      return range(one, one, one, one);
    },
    less: (start, end, bound) => {
      const curve: Float64Array | IMeasureOpen = cubic(start, end);
      if (!(curve instanceof Float64Array)) return [-Infinity, Infinity];
      const { least, greatest } = cubicRange(
        apart(curve, bound),
        0,
        0,
        end - start,
      );
      return [least, greatest];
    },
    passes: prepareCubicPassages(cubic, apart, order),
  };
}

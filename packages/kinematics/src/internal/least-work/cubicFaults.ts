import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import { cubicLevels } from "./cubicLevels";
import { fillCells } from "./fillCells";

/** Above the rounding of the few products and sums that give a value of a cubic. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -44);

/**
 * Find where one cubic leaves its bounds. Whether it does is exact but for rounding, and when is
 * found as nearly as `cubicLevels` finds a second.
 *
 * It is cut where it passes a bound. A part between two passages lies outside as a whole
 * or not at all, so its middle decides, and its turns give the greatest miss.
 *
 * @param start Second at which the cubic starts.
 */
export function cubicFaults(
  coefficients: Float64Array,
  start: number,
  seconds: number,
  { least, most, tolerance, scale, unit }: ICubicBounds,
  whole = AutoMovieGeometryCubicPieceOperations.cubicRange(
    coefficients,
    0,
    0,
    seconds,
  ),
): IFault[] {
  const size: number = coefficients.reduceRight(
    (sum: number, one: number): number => sum * seconds + Math.abs(one),
    0,
  );
  const free: number = tolerance + size * ROUNDING;
  const { cubicRange, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  if (whole.greatest <= most + free && whole.least >= least - free) return [];

  const cuts: readonly number[] = [
    0,
    ...[most + free, least - free]
      .filter((level: number): boolean => Math.abs(level) < Infinity)
      .flatMap((level: number): number[] => cubicLevels(coefficients, seconds, level))
      .sort((a: number, b: number): number => a - b),
    seconds,
  ];
  const faults: IFault[] = [];
  for (let index: number = 1; index < cuts.length; ++index) {
    const from: number = cuts[index - 1]!;
    const to: number = cuts[index]!;
    if (from === to && seconds > 0) continue;
    const middle: number = cubicValue(coefficients, 0, (from + to) / 2);
    if (middle <= most + free && middle >= least - free) continue;
    const range = from === 0 && to === seconds
      ? whole
      : cubicRange(coefficients, 0, from, to);
    const above: boolean = middle > most;
    const value: number = above ? range.greatest - most : range.least - least;
    const inside = (second: number): number => Math.min(
      Math.max(second - start, from),
      to,
    );
    const interval: IAutoMovieMotionInterval = {
      start: start + from,
      end: start + to,
    };
    faults.push({
      interval,
      worst: start + (above ? range.greatestAt : range.leastAt),
      remains: { value, unit },
      weight: Math.abs(value) / scale,
      cells: fillCells(interval, (begin: number, end: number): number => {
        const own = cubicRange(coefficients, 0, inside(begin), inside(end));
        return Math.max(0, above ? own.greatest - most : least - own.least) / scale;
      }),
    });
  }
  return faults;
}

import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ISeam } from "./ISeam";

/**
 * Part of a value by which its left and right side may differ where nothing changes.
 *
 * Sixty links in a row that each round by four units in the last place differ by 5e-14 of
 * the greatest length. This leaves a factor of 10^4. It is no tolerance of a motion: it
 * holds for places up to 10^5 m and counts for lengths below 1 m as for 1 m.
 */
const ROUNDING: number = 1 / 1073741824;

/**
 * Part of a value, for each second of the shorter piece, by which the rates at a knot may
 * differ. The coefficients of a cubic divide a difference of two values by its length, so
 * they carry the rounding of the values as an error of the rate.
 */
const DIVIDED: number = 64 * Number.EPSILON;

/**
 * Tell how far the value and the rate at the end of one piece lie from those at the begin
 * of the next, and how far rounding alone may part them.
 *
 * Two unit quaternions lie half as far apart as their attitudes, in radians.
 *
 * @param width Number of components, 4 for an attitude.
 */
export function compareSides(
  width: number,
  left: compareSides.IPiece,
  right: compareSides.IPiece,
): Pick<ISeam, "value" | "valueSpan" | "rate" | "rateSpan"> {
  const turn: number = width === 4 ? 2 : 1;
  let [size, speed, apart, bent]: [number, number, number, number] = [
    0, 0, 0, 0,
  ];
  for (let component: number = 0; component < width; ++component) {
    const last: number = left.first + 4 * component;
    const next: number = right.first + 4 * component;
    const value: number = right.coefficients[next]!;
    const rate: number = right.coefficients[next + 1]!;
    const jump: number = value -
      AutoMovieGeometryCubicPieceOperations.cubicValue(left.coefficients, last, left.seconds);
    const bend: number = rate -
      AutoMovieGeometryCubicPieceOperations.cubicRate(left.coefficients, last, left.seconds);
    size += value * value;
    speed += rate * rate;
    apart += jump * jump;
    bent += bend * bend;
  }
  return {
    value: turn * Math.sqrt(apart),
    valueSpan: ROUNDING * Math.max(1, Math.sqrt(size)),
    rate: turn * Math.sqrt(bent),
    rateSpan: ROUNDING * Math.max(1, turn * Math.sqrt(speed)) + (DIVIDED * turn * Math.sqrt(size)) / Math.min(left.seconds, right.seconds),
  };
}
export namespace compareSides {
  /** One piece of a curve. */
  export interface IPiece {
    /** The list that holds its coefficients. */
    readonly coefficients: Float64Array;

    /** Where the first of them stands. */
    readonly first: number;

    /** Length of the piece, seconds. */
    readonly seconds: number;
  }
}

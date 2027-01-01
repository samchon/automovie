import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveStretch } from "./ICurveStretch";
import { curveVariation } from "./curveVariation";
import { lengthOf } from "./lengthOf";
import { multiplyVariation } from "./multiplyVariation";
import { unitVariation } from "./unitVariation";

const { cubicRange, cubicValue } = AutoMovieGeometryCubicPieceOperations;

/**
 * Bound the rates of an attitude whose four numbers follow one cubic each.
 *
 * The four numbers are brought to unit length, so their own length bounds the result from
 * below. It is at least their part along the direction of their middle. Where that part
 * is not above 0 everywhere, no rate has a bound here, and a shorter interval may have
 * one. The turn takes the unit numbers twice.
 */
export function attitudeVariation(stretch: ICurveStretch): Float64Array {
  const { coefficients, seconds } = stretch;
  const middle: number[] = [0, 4, 8, 12].map((offset: number): number =>
    cubicValue(
      coefficients,
      offset,
      seconds / 2,
    ),
  );
  const length: number = lengthOf(middle);
  if (length === 0)
    return Float64Array.of(1, Infinity, Infinity, Infinity, Infinity);
  // Keep the original projection order. An overflowing norm can erase the denominator.
  if (seconds >= 0 && seconds < Infinity && length > 0 && length < Infinity &&
      coefficients.length === 16 && isConstant(coefficients)) {
    let projection = 0;
    for (let c = 0; c < 4; ++c)
      projection += (middle[c]! / length) * coefficients[4 * c]!;
    if (projection > 0) return Float64Array.of(1, 0, 0, 0, 0);
  }
  const along: Float64Array = new Float64Array(4);
  middle.forEach((value: number, c: number): void => {
    for (let j: number = 0; j < 4; ++j)
      along[j]! += (value / length) * coefficients[4 * c + j]!;
  });
  const { least } = cubicRange(
    along,
    0,
    0,
    seconds,
  );
  if (least <= 0)
    return Float64Array.of(1, Infinity, Infinity, Infinity, Infinity);

  const row: Float64Array = unitVariation(curveVariation(stretch), least);
  return multiplyVariation(row, row);
}

/** A constant piece has no terms of positive degree in any component. */
function isConstant(coefficients: Float64Array): boolean {
  for (let i = 0; i < 16; i += 4)
    if (coefficients[i + 1] !== 0 || coefficients[i + 2] !== 0 || coefficients[i + 3] !== 0)
      return false;
  return true;
}

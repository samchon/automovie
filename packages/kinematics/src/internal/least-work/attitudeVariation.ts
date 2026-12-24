import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveStretch } from "./ICurveStretch";
import { curveVariation } from "./curveVariation";
import { multiplyVariation } from "./multiplyVariation";

/** How many ways lead to order `k` with `j` of them in the first factor, for `j` below `k`. */
const WAYS: readonly (readonly number[])[] = [
  [],
  [1],
  [1, 2],
  [1, 3, 3],
  [1, 4, 6, 4],
];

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
    AutoMovieGeometryCubicPieceOperations.cubicValue(
      coefficients,
      offset,
      seconds / 2,
    ),
  );
  const length: number = Math.hypot(...middle);
  if (length === 0)
    return Float64Array.of(1, Infinity, Infinity, Infinity, Infinity);
  const along: Float64Array = new Float64Array(4);
  middle.forEach((value: number, c: number): void => {
    for (let j: number = 0; j < 4; ++j)
      along[j]! += (value / length) * coefficients[4 * c + j]!;
  });
  const { least } = AutoMovieGeometryCubicPieceOperations.cubicRange(
    along,
    0,
    0,
    seconds,
  );
  if (least <= 0)
    return Float64Array.of(1, Infinity, Infinity, Infinity, Infinity);

  const numbers: Float64Array = curveVariation(stretch);
  // The rates of the length of the four numbers, and those of the unit numbers.
  const lengths: number[] = [0];
  const unit: number[] = [1];
  for (let k: number = 1; k <= 4; ++k) {
    let inner: number = 0;
    let carried: number = 0;
    for (let j: number = 1; j < k; ++j) {
      inner +=
        WAYS[k]![j]! * (numbers[j]! * numbers[k -
        j]! +
        lengths[j]! * lengths[k -
        j]!);
      carried += WAYS[k]![j]! * lengths[j]! * unit[k - j]!;
    }
    lengths.push(numbers[k]! + inner / (2 * least));
    // The first rate is square to the unit numbers, so a change of the length adds nothing to it.
    unit.push(
      k === 1
        ? numbers[1]! / least
        : (numbers[k]! + carried + lengths[k]!) / least,
    );
  }
  const row: Float64Array = Float64Array.from(unit);
  return multiplyVariation(row, row);
}

import { PRODUCT_WAYS } from "./PRODUCT_WAYS";

/**
 * Bound the rates of a row of numbers that is brought to unit length.
 *
 * The square of the length is the product of the row with itself, and the row is the unit row
 * times that length. Both product rules give one rate after the other.
 *
 * @param numbers Greatest length of the row and of its first to fourth rate.
 * @param least Least length of the row, above 0.
 */
export function unitVariation(numbers: Float64Array, least: number): Float64Array {
  // The rates of the length of the row, and those of the unit row.
  const lengths: number[] = [0];
  const unit: number[] = [1];
  for (let k: number = 1; k <= 4; ++k) {
    let inner: number = 0;
    let carried: number = 0;
    for (let j: number = 1; j < k; ++j) {
      const ways: number = PRODUCT_WAYS[k]![j]!;
      inner += ways * (numbers[j]! * numbers[k - j]! + lengths[j]! * lengths[k - j]!);
      carried += ways * lengths[j]! * unit[k - j]!;
    }
    lengths.push(numbers[k]! + inner / (2 * least));
    // The first rate is square to the unit row, so a change of the length adds nothing to it.
    unit.push(
      k === 1
        ? numbers[1]! / least
        : (numbers[k]! + carried + lengths[k]!) / least,
    );
  }
  return Float64Array.from(unit);
}

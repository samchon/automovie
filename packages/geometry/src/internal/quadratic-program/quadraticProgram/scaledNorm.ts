import { squareOf } from "../../scalar-arithmetic/squareOf";

/** Euclidean norm by scaled sum of squares, avoiding overflow. */
export function scaledNorm(
  values: Float64Array,
  scales: Float64Array,
  inverse: boolean,
): number {
  let largest: number = 0;
  let sum: number = 0;
  for (let at: number = 0; at < values.length; at++) {
    const value: number = Math.abs(
      inverse ? values[at]! / scales[at]! : values[at]! * scales[at]!,
    );
    if (value === 0) continue;
    if (value > largest) {
      sum = 1 + sum * squareOf(largest / value);
      largest = value;
    } else sum += squareOf(value / largest);
  }
  return largest * Math.sqrt(sum);
}

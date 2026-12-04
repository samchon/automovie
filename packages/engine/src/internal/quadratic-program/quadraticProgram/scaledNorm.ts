/*
 * Scaled sum-of-squares keeps finite Euclidean norms away from overflow.
 */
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
      sum = 1 + sum * (largest / value) ** 2;
      largest = value;
    } else sum += (value / largest) ** 2;
  }
  return largest * Math.sqrt(sum);
}

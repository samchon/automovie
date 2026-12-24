/** Control values of the cubics with the given values and rates at both ends of a span. */
export function spanControls(
  from: Float64Array,
  fromRate: Float64Array,
  to: Float64Array,
  toRate: Float64Array,
  seconds: number,
): readonly (readonly number[])[] {
  return Array.from(from, (value: number, index: number): readonly number[] => [
    value,
    value + (seconds * fromRate[index]!) / 3,
    to[index]! - (seconds * toRate[index]!) / 3,
    to[index]!,
  ]);
}

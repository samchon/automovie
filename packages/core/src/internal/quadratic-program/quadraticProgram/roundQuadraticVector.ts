/**
 * Round twofold components to binary64 where the vector API needs one value.
 */
export function roundQuadraticVector(
  values: Float64Array,
  into: Float64Array,
): void {
  for (let at: number = 0; at < into.length; at++)
    into[at] = values[2 * at]! + values[2 * at + 1]!;
}

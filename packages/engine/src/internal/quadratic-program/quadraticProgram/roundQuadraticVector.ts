/*
 * Round each twofold component only where the vector API needs one binary64
 * value.
 */
export function roundQuadraticVector(values: Float64Array, into: Float64Array): void {
  for (let at: number = 0; at < into.length; at++)
    into[at] = values[2 * at]! + values[2 * at + 1]!;
}

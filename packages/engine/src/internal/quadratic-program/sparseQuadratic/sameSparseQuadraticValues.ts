/**
 * Test whether values repeat a snapshot bit for bit.
 *
 * @param snapshot The stored values.
 * @param values The supplied values.
 * @returns Whether every snapshot entry is the same value as its counterpart.
 */
export function sameSparseQuadraticValues(
  snapshot: Float64Array,
  values: readonly number[],
): boolean {
  return snapshot.every((value, at) => Object.is(value, values[at]));
}

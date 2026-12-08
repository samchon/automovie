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
  for (let at: number = 0; at < snapshot.length; at++)
    if (!Object.is(snapshot[at], values[at])) return false;
  return true;
}

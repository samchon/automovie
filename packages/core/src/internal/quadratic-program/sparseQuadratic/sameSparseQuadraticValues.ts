/**
 * Test whether values repeat a snapshot bit for bit.
 *
 * @param snapshot The stored values.
 * @param values The supplied values.
 * @param retained Slots used by the conic problem. Defaults to every slot.
 * @returns Whether each used entry agrees with its snapshot.
 */
export function sameSparseQuadraticValues(
  snapshot: Float64Array,
  values: readonly number[],
  retained?: Int32Array,
): boolean {
  if (retained !== undefined) {
    for (let i: number = 0; i < retained.length; i++) {
      const at: number = retained[i]!;
      if (!Object.is(snapshot[at], values[at])) return false;
    }
    return true;
  }
  for (let at: number = 0; at < snapshot.length; at++)
    if (!Object.is(snapshot[at], values[at])) return false;
  return true;
}

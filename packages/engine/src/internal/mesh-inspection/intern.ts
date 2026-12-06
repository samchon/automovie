/*
 * The ordinal of a key in an interning table, assigned from zero in first-seen
 * order.
 * Parameter table: Ordinal by key; a new key is added with the table's size as its
 * ordinal.
 * Parameter key: Key to look up.
 * Returns: The key's ordinal, which equals the table's former size when the key
 * is new.
 */
export function intern(table: Map<number, number>, key: number): number {
  /*
   * The ordinal already assigned, if any.
   */
  const known: number | undefined = table.get(key);
  if (known !== undefined) return known;

  /*
   * The next free ordinal.
   */
  const next: number = table.size;
  table.set(key, next);
  return next;
}

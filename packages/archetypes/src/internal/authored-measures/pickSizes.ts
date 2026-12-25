/**
 * The entries of a table that belong to the sizes an object has.
 *
 * @param table Something about each size, such as its published range.
 * @param own The sizes of the parts this object has.
 * @returns The entries of exactly those sizes that the table names.
 */
export function pickSizes<D extends string, Entry>(
  table: Readonly<Partial<Record<D, Entry>>>,
  own: readonly D[],
): Partial<Record<D, Entry>> {
  const picked: Partial<Record<D, Entry>> = {};
  for (const key of own) if (table[key] !== undefined) picked[key] = table[key];
  return picked;
}

/**
 * Order the couplings of a rig so that each one stands behind those that give what it reads.
 *
 * Each coupling and each thing that it waits for is read once, so a long chain costs no more than
 * its length, from whichever end it is stated. Couplings that wait for each other in a ring, for
 * something behind one, or for what no coupling gives are left out.
 *
 * @param followers The coordinate to which each coupling gives its value.
 * @param waits The coordinates that each coupling needs another one to give first, or `null` for a
 *   coupling that is not asked.
 */
export function orderFollowers(
  followers: readonly number[],
  waits: readonly (ReadonlySet<number> | null)[],
): readonly number[] {
  const missing: number[] = waits.map((open) => open?.size ?? -1);
  const readers: Map<number, number[]> = new Map();
  waits.forEach((open, index): void => {
    for (const one of open ?? []) {
      const own: number[] | undefined = readers.get(one);
      if (own) own.push(index);
      else readers.set(one, [index]);
    }
  });
  const order: number[] = missing.flatMap((count, index) => (count === 0
    ? [index]
    : []));
  // The list grows while it is read.
  for (const index of order)
    for (const reader of readers.get(followers[index]!) ?? []) {
      missing[reader] = missing[reader]! - 1;
      if (missing[reader] === 0) order.push(reader);
    }
  return order;
}

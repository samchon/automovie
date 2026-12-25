/**
 * Give each key that has no place on a way one that lies evenly between its neighbours.
 *
 * Before the first known one the way begins at 0. Behind the last known one the last key lies at
 * the end of the way.
 *
 * @param known The parameter of each key, or `null`.
 */
export function spreadKeys(
  known: readonly (number | null)[],
): readonly number[] {
  const placed: number[] = [];
  while (placed.length < known.length) {
    const first: number = placed.length;
    const own: number | null = known[first]!;
    if (own !== null) {
      placed.push(own);
      continue;
    }
    const next: number = known.findIndex(
      (one, index) => index > first && one !== null,
    );
    const count: number = (next === -1 ? known.length : next) - first;
    const before: number = first === 0 ? 0 : placed[first - 1]!;
    const after: number = next === -1 ? 1 : known[next]!;
    for (let key: number = 1; key <= count; ++key)
      placed.push(before + ((after - before) * key) / (next === -1 ? count : count + 1));
  }
  return placed;
}

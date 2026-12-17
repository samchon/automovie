/**
 * A table `[at, value][]` with `at` increasing, read at a place: straight
 * between its rows and held past its ends.
 */
export function humanNailTabled(
  table: readonly [number, number][],
  at: number,
): number {
  let i: number = 0;
  while (i < table.length - 2 && at >= table[i + 1]![0]) i += 1;
  const [a, b]: [[number, number], [number, number]] = [
    table[i]!,
    table[i + 1]!,
  ];
  return (
    a[1] +
    (b[1] - a[1]) * Math.max(0, Math.min(1, (at - a[0]) / (b[0] - a[0])))
  );
}

/**
 * Find where a polynomial changes its sign between two numbers.
 *
 * Between two neighbouring roots of its derivative it only rises or only falls, so each
 * interval holds one root at most, and halving finds it.
 *
 * @param coefficients From the constant on.
 * @param near How wide the interval may be whose middle is given as the root.
 */
export function rootsBetween(
  coefficients: readonly number[],
  from: number,
  to: number,
  near: number,
): readonly number[] {
  if (coefficients.length < 2) return [];
  const read = (at: number): number => coefficients.reduceRight(
    (sum, one) => sum * at + one,
    0,
  );
  const slope: readonly number[] = coefficients.slice(1).map(
    (one, index) => one * (index + 1),
  );
  const borders: readonly number[] = [
    from,
    ...rootsBetween(slope, from, to, near),
    to,
  ];
  const roots: number[] = [];
  for (let index: number = 1; index < borders.length; ++index) {
    let [low, high]: readonly [number, number] = [
      borders[index - 1]!,
      borders[index]!,
    ];
    const [begin, end]: readonly [number, number] = [read(low), read(high)];
    if (begin * end >= 0) continue;
    while (high - low > near) {
      const middle: number = (low + high) / 2;
      // Two neighbouring numbers have none between them.
      if (middle <= low || middle >= high) break;
      if (read(middle) * begin > 0) low = middle;
      else high = middle;
    }
    roots.push((low + high) / 2);
  }
  return roots;
}

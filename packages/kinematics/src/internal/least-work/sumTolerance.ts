import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * Greatest miss of a sum that counts as none.
 *
 * One coordinate alone may be off by its own tolerance, so the sum may be by the least of them.
 * Those that count by their own value decide it. Where none does, each term counts with the
 * steepest slope of its table, and as if what multiplies it were 1.
 *
 * @param each Greatest miss of one coordinate, in its own unit.
 */
export function sumTolerance(
  { coordinates, factors, tables, times }: IAutoMovieResolvedRig.ISum,
  each: (coordinate: number) => number,
): number {
  const slots: readonly number[] = [...factors.keys()].filter(
    (slot) => factors[slot] !== 0,
  );
  const plain: readonly number[] = slots.filter(
    (slot) => (tables?.[slot] ?? null) === null && (times?.[slot] ?? -1) < 0,
  );
  const misses: readonly number[] = (plain.length > 0 ? plain : slots).flatMap((
    slot,
  ) => {
    const slope: number = steepest(tables?.[slot] ?? null);
    return slope === 0 ? [] : [Math.abs(factors[slot]!) * slope * each(coordinates[slot]!)];
  });
  return misses.length === 0 ? 0 : Math.min(...misses);
}

function steepest(table: IAutoMovieResolvedRig.IRows | null): number {
  if (table === null) return 1;
  const { rows } = table;
  let most: number = 0;
  for (let row: number = 2; row < rows.length; row += 2)
    most = Math.max(
      most,
      Math.abs((rows[row + 1]! - rows[row - 1]!) / (rows[row]! - rows[row - 2]!)),
    );
  return most;
}

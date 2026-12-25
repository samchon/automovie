import { NEAREST } from "./NEAREST";

/**
 * All knots of several curves in rising order.
 *
 * Knots that differ by rounding alone become one. A stated second is kept to the last bit, and
 * two stated ones are never joined.
 */
export function joinKnots(
  rows: readonly Float64Array[],
  stated: Iterable<number>,
): readonly number[] {
  const fixed: ReadonlySet<number> = new Set(stated);
  const knots: number[] = [];
  for (
    const second of
    Float64Array.from(rows.flatMap((row) => Array.from(row))).sort()
  ) {
    const last: number | undefined = knots.at(-1);
    if (
      last === undefined ||
      second - last > NEAREST ||
      (second !== last &&
      fixed.has(second) &&
      fixed.has(last))
    )
      knots.push(second);
    else if (fixed.has(second)) knots[knots.length - 1] = second;
  }
  return knots;
}

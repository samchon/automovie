import type { IMomentRow } from "./IMomentRow";

/**
 * Movements that last as short as a limit allows because nobody wanted any duration.
 *
 * A row between the same two moments that wants one or states one speaks for the
 * movement too.
 */
export function hurriedRows(
  rows: readonly IMomentRow[],
  seconds: Float64Array,
  tolerance: number,
): Int32Array {
  if (!rows.some((row) => row.layer === 3 && row.least > 0))
    return new Int32Array();
  const spoken: Set<string> = new Set();
  for (const { from, to, layer, least, most } of rows)
    if (layer === 1 || least === most)
      spoken.add(`${from}:${to}`).add(`${to}:${from}`);
  return Int32Array.from(
    rows
      .filter(({ from, to, layer, least }: IMomentRow): boolean =>
        layer === 3 && least > 0 && !spoken.has(`${from}:${to}`) &&
        seconds[to] - seconds[from] <= least + tolerance)
      .map(({ duration }: IMomentRow): number => duration),
  );
}

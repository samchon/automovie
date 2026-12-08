import type { ObjectRowReader } from "./ObjectRowReader";

/** Share one row read among the samples of a single time. */
export function memoizeObjectRow(
  read: (t: number) => readonly (number[] | undefined)[],
  t: number,
): ObjectRowReader {
  let row: readonly (number[] | undefined)[] | undefined;
  return () => (row ??= read(t));
}

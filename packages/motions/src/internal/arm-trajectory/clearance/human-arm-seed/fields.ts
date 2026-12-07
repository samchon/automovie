/**
 * A record's own fields in the order of their names.
 */
export function fields(record: object): [string, unknown][] {
  return Object.entries(record).sort(
    ([a]: [string, unknown], [b]: [string, unknown]): number =>
      a < b ? -1 : a > b ? 1 : 0,
  );
}

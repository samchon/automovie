/** Whether a value names an entry of a table, inherited names excluded. */
export function isTableKey<K extends string>(
  table: Readonly<Record<K, unknown>>,
  value: unknown,
): value is K {
  return typeof value === "string" && Object.hasOwn(table, value);
}

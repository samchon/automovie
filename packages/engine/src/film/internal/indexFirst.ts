/*
 * Index records by key, keeping the first record of a repeated key.
 */
export function indexFirst<T>(
  records: readonly T[],
  key: (record: T) => string,
): Map<string, T> {
  const index: Map<string, T> = new Map();
  for (const record of records) {
    const id: string = key(record);
    if (index.has(id) === false) index.set(id, record);
  }
  return index;
}

/** Index each list on first use. An ambiguous name cannot select a target. */
export function uniqueTargets<T>(
  name: (value: T) => string,
): (values: readonly T[], id: string) => T | undefined {
  const lists = new Map<readonly T[], Map<string, T | undefined>>();
  return (values, id) => {
    let index = lists.get(values);
    if (!index) {
      index = new Map();
      for (const value of values) {
        const key = name(value);
        index.set(key, index.has(key) ? undefined : value);
      }
      lists.set(values, index);
    }
    return index.get(id);
  };
}

import type { IIndexed } from "./IIndexed";

/*
 * Group values by key, keeping each value's declaration index.
 */
export function indexBy<Value>(
  values: readonly Value[],
  key: (value: Value) => string,
): Map<string, IIndexed<Value>[]> {
  const indexed: Map<string, IIndexed<Value>[]> = new Map();
  values.forEach((value: Value, index: number): void => {
    const id: string = key(value);
    const matches: IIndexed<Value>[] | undefined = indexed.get(id);
    if (matches === undefined) indexed.set(id, [{ value, index }]);
    else matches.push({ value, index });
  });
  return indexed;
}

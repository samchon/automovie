import type { IRegistryRecord } from "./IRegistryRecord";

/**
 * Group values by key, keeping each value's declaration index.
 */
export function indexBy<Value>(
  values: readonly Value[],
  key: (value: Value) => string,
): Map<string, IRegistryRecord<Value>[]> {
  const indexed: Map<string, IRegistryRecord<Value>[]> = new Map();
  values.forEach((value: Value, index: number): void => {
    const id: string = key(value);
    const matches: IRegistryRecord<Value>[] | undefined = indexed.get(id);
    if (matches === undefined) indexed.set(id, [{ value, index }]);
    else matches.push({ value, index });
  });
  return indexed;
}

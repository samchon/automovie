import type { IEnvironmentTable } from "./IEnvironmentTable";
import { findEnvironmentValue } from "./findEnvironmentValue";

/**
 * The value a table holds under a key equal to this one, or else the one `make`
 * gives, which the table then holds.
 */
export function internEnvironmentValue<Value>(
  table: IEnvironmentTable<Value>,
  key: unknown,
  hash: number,
  make: () => Value,
): Value {
  const held: Value | undefined = findEnvironmentValue(table, key, hash);
  if (held !== undefined) return held;
  const value: Value = make();
  const bucket: IEnvironmentTable.IEntry<Value>[] | undefined =
    table.buckets.get(hash);
  if (bucket === undefined) table.buckets.set(hash, [{ key, value }]);
  else bucket.push({ key, value });
  table.size += 1;
  return value;
}

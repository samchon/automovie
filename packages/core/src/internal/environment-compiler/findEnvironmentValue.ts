import type { IEnvironmentTable } from "./IEnvironmentTable";
import { sameEnvironmentValue } from "./sameEnvironmentValue";

/** The value a table holds under a key equal to this one, or `undefined`. */
export function findEnvironmentValue<Value>(
  table: IEnvironmentTable<Value>,
  key: unknown,
  hash: number,
): Value | undefined {
  return table.buckets
    .get(hash)
    ?.find((entry: IEnvironmentTable.IEntry<Value>): boolean =>
      sameEnvironmentValue(entry.key, key),
    )?.value;
}

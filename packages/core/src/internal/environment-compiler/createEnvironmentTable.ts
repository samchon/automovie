import type { IEnvironmentTable } from "./IEnvironmentTable";

/** A table that holds nothing yet. */
export function createEnvironmentTable<Value>(): IEnvironmentTable<Value> {
  return { buckets: new Map(), size: 0 };
}

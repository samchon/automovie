import type { IParentedRecord } from "./IParentedRecord";

/*
 * Each record's parent by id; a repeated id keeps its first record.
 */
export function parentsOf(
  records: readonly IParentedRecord[],
): Map<string, string | null> {
  const parents: Map<string, string | null> = new Map();
  for (const record of records)
    if (!parents.has(record.id)) parents.set(record.id, record.parent);
  return parents;
}

import { equal } from "./equal";

/*
 * Match an independently measured ledger by stable key and compare values.
 */
export function ledger<Key extends string, Value extends string>(
  path: string,
  saved: readonly Record<Key | Value, string>[],
  current: readonly Record<Key | Value, string>[],
  key: Key,
  value: Value,
): void {
  const measured: Map<string, string> = new Map();
  for (const row of current) {
    const address: string = row[key];
    if (measured.has(address))
      throw new Error(
        `take-provenance: current ${path} duplicate "${address}"`,
      );
    measured.set(address, row[value]);
  }
  for (const row of saved) {
    const address: string = row[key];
    if (!measured.has(address))
      throw new Error(`take-provenance: ${path} missing "${address}"`);
    equal(`${path}[${address}].${value}`, row[value], measured.get(address));
    measured.delete(address);
  }
  const added: string | undefined = measured.keys().next().value;
  if (added !== undefined)
    throw new Error(`take-provenance: ${path} added "${added}"`);
}

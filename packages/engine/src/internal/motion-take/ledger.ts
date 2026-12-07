import { equal } from "./equal";

/**
 * Match an independently measured ledger by stable key and compare values.
 */
export function ledger<Key extends string, Value extends string>(
  path: string,
  saved: readonly Record<Key | Value, string>[],
  current: readonly Record<Key | Value, string>[],
  key: Key,
  value: Value,
): void {
  current.forEach((row: Record<Key | Value, string>, index: number): void => {
    const address: string = row[key];
    if (
      current.findIndex(
        (other: Record<Key | Value, string>): boolean =>
          other[key] === address,
      ) < index
    )
      throw new Error(
        `take-provenance: current ${path} duplicate "${address}"`,
      );
  });
  const matched: string[] = [];
  for (const row of saved) {
    const address: string = row[key];
    const found: Record<Key | Value, string> | undefined = current.find(
      (other: Record<Key | Value, string>): boolean => other[key] === address,
    );
    if (found === undefined || matched.includes(address))
      throw new Error(`take-provenance: ${path} missing "${address}"`);
    equal(`${path}[${address}].${value}`, row[value], found[value]);
    matched.push(address);
  }
  const added: string | undefined = current.find(
    (row: Record<Key | Value, string>): boolean => !matched.includes(row[key]),
  )?.[key];
  if (added !== undefined)
    throw new Error(`take-provenance: ${path} added "${added}"`);
}

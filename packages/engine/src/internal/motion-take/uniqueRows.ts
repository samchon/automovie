import { invalid } from "./invalid";

/**
 * Check every ledger row, retaining each key once for duplicate checks.
 */
export function uniqueRows(
  value: unknown,
  path: string,
  read: (row: unknown, path: string) => string,
): Set<string> {
  if (!Array.isArray(value)) invalid(path, "expected an array");
  const keys: Set<string> = new Set();
  for (let index: number = 0; index < value.length; index++) {
    const address: string = `${path}[${index}]`;
    const key: string = read(value[index], address);
    if (keys.has(key)) invalid(address, `duplicates "${key}"`);
    keys.add(key);
  }
  return keys;
}

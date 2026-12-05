import { identifier } from "./identifier";
import { invalid } from "./invalid";
import { object } from "./object";
import { properties } from "./properties";

/**
 * Check one file identity and return its ledger key.
 */
export function file(value: unknown, path: string): string {
  const row: Record<string, unknown> = object(value, path);
  properties(row, path, ["path", "sha256"]);
  const address: string = identifier(row.path, `${path}.path`);
  if (typeof row.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(row.sha256))
    invalid(
      `${path}.sha256`,
      "expected a lowercase hexadecimal SHA-256 digest",
    );
  return address;
}

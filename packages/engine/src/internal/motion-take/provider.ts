import { identifier } from "./identifier";
import { object } from "./object";
import { properties } from "./properties";

/**
 * Check one named provider and return its binding key.
 */
export function provider(value: unknown, path: string): string {
  const row: Record<string, unknown> = object(value, path);
  properties(row, path, ["id", "version"]);
  identifier(row.version, `${path}.version`);
  return identifier(row.id, `${path}.id`);
}

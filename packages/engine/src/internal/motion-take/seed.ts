import { identifier } from "./identifier";
import { invalid } from "./invalid";
import { object } from "./object";
import { properties } from "./properties";

/**
 * Check one exact seed string and return its owner key.
 */
export function seed(value: unknown, path: string): string {
  const row: Record<string, unknown> = object(value, path);
  properties(row, path, ["id", "value"]);
  if (typeof row.value !== "string")
    invalid(`${path}.value`, "expected a string");
  return identifier(row.id, `${path}.id`);
}

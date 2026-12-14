import { invalid } from "./invalid";

/**
 * Check an exact set of fields before evaluating their relationships.
 */
export function properties(
  record: Record<string, unknown>,
  path: string,
  fields: readonly string[],
): void {
  for (const key of Object.keys(record))
    if (!fields.includes(key)) invalid(`${path}.${key}`, "unexpected property");
  for (const key of fields)
    if (!Object.hasOwn(record, key))
      invalid(`${path}.${key}`, "required property");
}

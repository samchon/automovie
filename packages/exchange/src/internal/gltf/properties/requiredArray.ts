import { ImportFault } from "../../fault/ImportFault";

/**
 * Require an actual JSON array at a named external-document path.
 */
export function requiredArray(value: unknown, path: string): unknown[] {
  if (Array.isArray(value) === false)
    throw new ImportFault(path, "It must be a list.");
  return value as unknown[];
}

import { ImportFault } from "../../fault/ImportFault";

/**
 * Copies a numeric tuple or its fallback.
 *
 * A supplied tuple must match the fallback length.
 */
export function numericTuple(
  value: unknown,
  path: string,
  fallback: readonly number[],
): number[] {
  if (value === undefined) return [...fallback];
  if (
    Array.isArray(value) === false ||
    value.length !== fallback.length ||
    // A number text such as 1e999 overflows when the JSON is parsed.
    (value as unknown[]).some(
      (entry: unknown): boolean =>
        typeof entry !== "number" || Math.abs(entry) === Infinity,
    )
  )
    throw new ImportFault(path, `It must hold exactly ${fallback.length} numbers.`);
  return [...(value as number[])];
}

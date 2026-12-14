import { invalid } from "./invalid";

/**
 * Check a stable textual address without coercing or trimming it.
 */
export function identifier(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() !== value)
    invalid(path, "expected a string without surrounding whitespace");
  return value;
}

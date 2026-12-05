import { invalid } from "./invalid";

/**
 * Require a JSON record before reading its fields.
 */
export function object(value: unknown, path: string): Record<string, unknown> {
  if (
    value === null ||
    typeof value !== "object" ||
    (Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null)
  )
    invalid(path, "expected an object");
  return value as Record<string, unknown>;
}

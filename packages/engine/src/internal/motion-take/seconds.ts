import { invalid } from "./invalid";

/**
 * Check both persisted time coordinates in their own clocks.
 */
export function seconds(value: unknown, path: string): void {
  if (typeof value !== "number" || value < 0)
    invalid(path, "expected nonnegative seconds");
}

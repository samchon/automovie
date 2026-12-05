import { up } from "./up";

/**
 * Return the previous binary64 value by reversing order through negation.
 */
export function down(value: number): number {
  return -up(-value);
}

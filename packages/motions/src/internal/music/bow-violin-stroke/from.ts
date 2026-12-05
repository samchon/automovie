import type { BowViolinDirection } from "./BowViolinDirection";

/**
 * Where the hair meets the string as the stroke starts.
 * Parameter direction: The bow's direction; down when absent.
 * Returns: The share from frog to tip: 42% for an up-bow, 18% for a down-bow.
 */
export function from(direction: BowViolinDirection | undefined): number {
  return direction === "up" ? 0.42 : 0.18;
}

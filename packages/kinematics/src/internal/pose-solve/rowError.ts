import type { IPoseRow } from "./IPoseRow";

/** How far a value is outside of what is asked, in tolerances: above 0 too great, below 0 too small. */
export function rowError(
  { lower, upper }: Pick<IPoseRow, "lower" | "upper">,
): number {
  if (lower > 0) return -lower;
  return upper < 0 ? -upper : 0;
}

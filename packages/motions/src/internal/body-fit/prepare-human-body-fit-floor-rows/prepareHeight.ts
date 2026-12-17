import type { IHumanBodyFitRowsReading } from "../IHumanBodyFitRowsReading";

/**
 * A support candidate's height.
 * Parameter s: The candidate.
 * Returns: The reader of its height at a reading.
 */
export function prepareHeight(
  s: number,
): (
  r: IHumanBodyFitRowsReading,
) => number {
  return (r: IHumanBodyFitRowsReading): number => r.heights[s]!;
}

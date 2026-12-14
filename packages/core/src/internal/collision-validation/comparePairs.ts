import { compareCodeUnits } from "../text-order/compareCodeUnits";

/**
 * Order pairs by their stable first and second paths.
 */
export function comparePairs(
  a: { first: string; second: string },
  b: { first: string; second: string },
): number {
  return (
    compareCodeUnits(a.first, b.first) ||
    compareCodeUnits(a.second, b.second)
  );
}

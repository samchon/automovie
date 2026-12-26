import { segmentPiercesTriangle } from "./segmentPiercesTriangle";

/**
 * Strict intersection of an open segment with the interior of a triangle.
 * The five weights give the shares of the two ends and the three corners
 * respectively. Each group sums to one before rounding.
 *
 * @returns The meeting point and its shares, or null for contact or a miss.
 */
export function readSegmentPiercing(
  origin: readonly number[],
  target: readonly number[],
  triangle: readonly (readonly number[])[],
): { readonly point: readonly number[]; readonly shares: readonly number[] } | null {
  let hit: { readonly point: readonly number[]; readonly shares: readonly number[] } | null = null;
  segmentPiercesTriangle(origin, target, triangle, 0, (point, shares) => {
    hit = { point, shares };
    return true;
  });
  return hit;
}

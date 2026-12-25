import { segmentsMeet } from "../planar-outline/segmentsMeet";

/**
 * Find a closed polygon's first sample whose edge crosses a later one.
 *
 * Only non-adjacent edges count; -1 when the polygon is simple.
 */
export function solidTrimSelfCrossing(
  points: readonly [number, number][],
): number {
  const n: number = points.length;
  for (let i: number = 0; i < n; i++)
    for (let j: number = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (
        segmentsMeet(
          points[i]!,
          points[(i + 1) % n]!,
          points[j]!,
          points[(j + 1) % n]!,
        ) === "cross"
      )
        return i;
    }
  return -1;
}

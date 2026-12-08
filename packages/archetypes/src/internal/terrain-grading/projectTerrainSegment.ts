/**
 * Arc position of the closest point on a finite segment.
 *
 * @param x The point's offset from the segment's start along X, metres.
 * @param z Its offset along the plan's second axis, metres.
 * @param dx The segment's run along X, metres.
 * @param dz Its run along the second axis, metres.
 * @param length The segment's positive plan length, metres.
 * @returns The distance from the start to the closest point, clamped to the
 *   segment.
 */
export function projectTerrainSegment(
  x: number,
  z: number,
  dx: number,
  dz: number,
  length: number,
): number {
  return Math.max(0, Math.min(length, x * (dx / length) + z * (dz / length)));
}

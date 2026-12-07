/**
 * Cubic smoothstep complement on a normalized shoulder coordinate.
 *
 * @param progress Position across the shoulder, 0 at its inner edge and 1 at
 *   its outer edge; clamped.
 * @returns The grade's weight, 1 inside and 0 beyond the shoulder.
 */
export function taperTerrainShoulder(progress: number): number {
  const t: number = Math.max(0, Math.min(1, progress));
  return 1 - t * t * (3 - 2 * t);
}

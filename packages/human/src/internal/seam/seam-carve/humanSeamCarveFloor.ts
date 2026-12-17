/**
 * A recess's floor carved into its base by the cubic smooth minimum.
 *
 * @param base Base radial distance along the ray, mm.
 * @param bottom The recess floor's radial distance along the same ray, mm,
 *   or `Infinity` where the ray misses the recess.
 * @param width Blend width, mm: half the smaller of the recess's depth and
 *   its half extent across the base (`AutoMovieHumanSeamUnion.width`).
 * @returns Carved radial distance, mm, at most `min(base, bottom)` and at
 *   least that less `width / 6`.
 */
export function humanSeamCarveFloor(
  base: number,
  bottom: number,
  width: number,
): number {
  const k: number = Math.max(0, width - Math.abs(base - bottom)) / width;
  return Math.min(base, bottom) - (width * k * k * k) / 6;
}

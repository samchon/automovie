/**
 * A dent in its base: the base's radial distance lowered by the recess's
 * depth, which is zero outside the recess's window.
 *
 * @param base Base radial distance along the ray, mm.
 * @param depth The recess's depth along the ray, mm; must not be positive.
 * @returns Carved radial distance, mm, never over `base`.
 */
export function humanSeamCarveDent(base: number, depth: number): number {
  if (depth > 0)
    throw new Error(`A subtractive piece has a depth of ${depth} mm`);
  return base + depth;
}

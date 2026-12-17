/**
 * A bump on its base: the base's radial distance raised by the piece's
 * height, which is zero outside the piece's window.
 *
 * @param base Base radial distance along the ray, mm.
 * @param height The piece's height over the base along the ray, mm; must not be negative.
 * @returns Merged radial distance, mm, never under `base`.
 */
export function humanSeamUnionBump(base: number, height: number): number {
  if (height < 0)
    throw new Error(`An additive piece has a height of ${height} mm`);
  return base + height;
}

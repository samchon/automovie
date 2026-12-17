/**
 * A body piece merged with its base by the cubic smooth maximum.
 *
 * @param base Base radial distance along the ray, mm.
 * @param piece The piece's radial distance along the same ray, mm, or
 *   `-Infinity` where the ray misses the piece.
 * @param width Blend width, mm, from {@link width}.
 * @returns Merged radial distance, mm, at least `max(base, piece)` and at
 *   most that plus `width / 6`.
 */
export function humanSeamUnionBody(
  base: number,
  piece: number,
  width: number,
): number {
  const k: number = Math.max(0, width - Math.abs(base - piece)) / width;
  return Math.max(base, piece) + (width * k * k * k) / 6;
}

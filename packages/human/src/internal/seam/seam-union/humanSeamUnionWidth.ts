/**
 * The blend width of a piece from its own size: half the smaller of its
 * height over the base and its half extent across the base. The fillet the
 * smooth maximum draws then stays within the half of the piece next to the
 * base, so the piece keeps its own shape over at least half its height and
 * half its extent, and a large piece rounds its join as a small one does at
 * its own scale.
 *
 * @param height The piece's greatest height over the base, mm.
 * @param halfExtent The piece's least half extent across the base (its window's half width), mm.
 * @returns Width, mm, positive.
 */
export function humanSeamUnionWidth(
  height: number,
  halfExtent: number,
): number {
  const w: number = Math.min(Math.abs(height), Math.abs(halfExtent)) / 2;
  if (w <= 0)
    throw new Error(`A piece of height ${height} and half extent ${halfExtent} mm has no blend width`);
  return w;
}

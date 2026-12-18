/**
 * Least distance by which a card triangle stands in front of a skin triangle.
 *
 * Ported from `_vertex_gap` and `_overlap_gap` in CharBaby's
 * blender/brow_attachment.py at 047e164d (MIT, Copyright (c) 2026 charbaby
 * contributors). Seen from the front, the gap is linear inside the overlap of
 * the two triangles, so its least value is at a corner of one inside the other
 * or where two edges cross.
 *
 * @param skin Corners of the skin triangle, each as X, Y and Z.
 * @param card Corners of the card triangle.
 * @returns Distance along +X, metres: negative where the skin is in front, and
 *   Infinity where the two do not overlap.
 */
export function measureHumanBrowGap(
  skin: ArrayLike<number>,
  card: ArrayLike<number>,
): number {
  let gap: number = Math.min(
    nearest(skin, card, -1),
    nearest(card, skin, 1),
  );
  for (let i: number = 0; i < 9; i += 3)
    for (let j: number = 0; j < 9; j += 3) {
      const a: number = (i + 3) % 9;
      const b: number = (j + 3) % 9;
      const ex: number = skin[a]! - skin[i]!;
      const ey: number = skin[a + 1]! - skin[i + 1]!;
      const ez: number = skin[a + 2]! - skin[i + 2]!;
      const sx: number = card[b]! - card[j]!;
      const sy: number = card[b + 1]! - card[j + 1]!;
      const sz: number = card[b + 2]! - card[j + 2]!;
      const oy: number = card[j + 1]! - skin[i + 1]!;
      const oz: number = card[j + 2]! - skin[i + 2]!;
      const determinant: number = ez * sy - ey * sz;
      if (!(Math.abs(determinant) > 1e-14)) continue;
      const u: number = (oz * sy - oy * sz) / determinant;
      const t: number = (oz * ey - oy * ez) / determinant;
      if (!(Math.min(u, t) >= -1e-7 && Math.max(u, t) <= 1 + 1e-7)) continue;
      gap = Math.min(gap, card[j]! + t * sx - skin[i]! - u * ex);
    }
  return gap;
}

/** Least signed X from a triangle to the points of another inside it. */
function nearest(
  points: ArrayLike<number>,
  triangle: ArrayLike<number>,
  sign: number,
): number {
  const by: number = triangle[4]! - triangle[1]!;
  const bz: number = triangle[5]! - triangle[2]!;
  const cy: number = triangle[7]! - triangle[1]!;
  const cz: number = triangle[8]! - triangle[2]!;
  const determinant: number = bz * cy - by * cz;
  if (!(Math.abs(determinant) > 1e-14)) return Infinity;
  let gap: number = Infinity;
  for (let i: number = 0; i < 9; i += 3) {
    const y: number = points[i + 1]! - triangle[1]!;
    const z: number = points[i + 2]! - triangle[2]!;
    const u: number = (z * cy - y * cz) / determinant;
    const t: number = (bz * y - by * z) / determinant;
    if (!(u >= -1e-7 && t >= -1e-7 && u + t <= 1 + 1e-7)) continue;
    const depth: number = triangle[0]! + u * (triangle[3]! - triangle[0]!) +
      t * (triangle[6]! - triangle[0]!);
    gap = Math.min(gap, sign * (points[i]! - depth));
  }
  return gap;
}

/**
 * Close a room from level rectangles that lie above each other, for a comparison with formulas.
 *
 * @param rings From the lowest up: height, middle along X, and half of the width along X and along Z.
 */
export function stackTestRings(
  rings: readonly (readonly [height: number, middle: number, x: number, z: number])[],
): { readonly positions: number[]; readonly indices: Uint32Array } {
  const positions: number[] = rings.flatMap(([y, middle, x, z]) =>
    [middle - x, y, -z, middle + x, y, -z, middle + x, y, z, middle - x, y, z]);
  const top: number = 4 * (rings.length - 1);
  const indices: number[] = [0, 1, 2, 0, 2, 3, top + 3, top + 2, top + 1, top + 3, top + 1, top];
  for (let at: number = 0; at < top; at += 4)
    for (let p: number = 0; p < 4; ++p) {
      const q: number = (p + 1) % 4;
      indices.push(at + p, at + 4 + q, at + q, at + p, at + 4 + p, at + 4 + q);
    }
  return { positions, indices: Uint32Array.from(indices) };
}

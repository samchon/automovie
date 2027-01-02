/** Read a field of the tile along the three axes at a rest point. */
export function projectHumanMicroRelief(
  field: ArrayLike<number>,
  size: number,
  pixel: number,
  point: readonly number[],
  normal: readonly number[],
): number {
  const edge: number = pixel * size;
  const invPixel: number = 1 / pixel;
  const mask: number = size - 1;
  const x: number = point[0]!;
  const y: number = point[1]!;
  const z: number = point[2]!;
  const n0: number = normal[0]!;
  const n1: number = normal[1]!;
  const n2: number = normal[2]!;
  const f0: number = n0 * n0;
  const forward: number = f0 * f0;
  const f1: number = n1 * n1;
  const up: number = f1 * f1;
  const f2: number = n2 * n2;
  const right: number = f2 * f2;
  // The source faces forward along its third axis, this package along its first.
  const sum: number =
    (forward === 0 ? 0 : forward * sampleTile(field, size, mask, invPixel, z, y)) +
    (up === 0 ? 0 : up * sampleTile(field, size, mask, invPixel, z - 0.084 * edge, x - 0.084 * edge)) +
    (right === 0 ? 0 : right * sampleTile(field, size, mask, invPixel, x + 0.321 * edge, y + 0.321 * edge));
  return sum / (forward + up + right);
}

function sampleTile(
  field: ArrayLike<number>,
  size: number,
  mask: number,
  invPixel: number,
  u: number,
  v: number,
): number {
  const x: number = u * invPixel;
  const y: number = v * invPixel;
  const i: number = Math.floor(x);
  const j: number = Math.floor(y);
  const tx: number = x - i;
  const ty: number = y - j;
  const i0: number = i & mask;
  const i1: number = (i + 1) & mask;
  const row0: number = size * (j & mask);
  const row1: number = size * ((j + 1) & mask);
  const a0: number = field[i0 + row0]!;
  const a1: number = field[i1 + row0]!;
  const b0: number = field[i0 + row1]!;
  const b1: number = field[i1 + row1]!;
  const top: number = a0 + (a1 - a0) * tx;
  const bot: number = b0 + (b1 - b0) * tx;
  return top + (bot - top) * ty;
}

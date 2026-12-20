import { deflateSync } from "fflate/browser";

/**
 * Triangle strips and sparse morphs reuse successive index differences.
 * Split the unsigned differences into little-endian byte planes so a run
 * crossing a 16-bit boundary has the same representation on either side.
 */
export function packHumanSkinIndices(
  field: ArrayLike<number | null>,
): Uint8Array | null {
  const count: number = field.length;
  if (count < 1024) return null;
  const planes = new Uint8Array(4 * count);
  let previous: number = 0;
  for (let i = 0; i < count; ++i) {
    const value: number = field[i]!;
    const delta: number = value - previous;
    for (let j = 0; j < 4; ++j) planes[j * count + i] = delta >>> (8 * j);
    previous = value;
  }
  const packed = deflateSync(planes, { level: 1 });
  return packed.length + 64 < planes.length ? packed : null;
}

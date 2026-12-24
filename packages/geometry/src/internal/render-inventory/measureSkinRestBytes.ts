import type { IAutoMovieMeshSkin } from "@automovie/interface";

/**
 * The GPU bytes of a skin's influences beyond the four that lie in the vertex
 * attributes; zero when no vertex has more.
 *
 * Each buffer vertex then stores its first pair and their number, two floats.
 * The pairs of joint and weight lie in a near-square float texture, two in
 * each texel.
 *
 * @param bufferVertices Vertices in the uploaded buffer.
 */
export function measureSkinRestBytes(
  skin: Pick<IAutoMovieMeshSkin, "influences" | "weights">,
  bufferVertices: number,
): number {
  const width: number = skin.influences ?? 4;
  let pairs: number = 0;
  if (width > 4)
    for (let first: number = 0; first < skin.weights.length; first += width) {
      let stored: number = 0;
      for (let slot: number = first; slot < first + width; ++slot)
        if (skin.weights[slot] !== 0) ++stored;
      pairs += Math.max(0, stored - 4);
    }
  if (pairs === 0) return 0;
  const texels: number = Math.ceil(pairs / 2);
  const side: number = Math.ceil(Math.sqrt(texels));
  return (
    bufferVertices * 2 * Float32Array.BYTES_PER_ELEMENT +
    side * Math.ceil(texels / side) * 4 * Float32Array.BYTES_PER_ELEMENT
  );
}

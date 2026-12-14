import type { IAutoMovieRenderTextureCost } from "@automovie/interface";

/**
 * Sum of the rows' bytes; `null` when one is unknown or the sum is unsafe.
 */
export function sumTextureBytes(
  textures: readonly IAutoMovieRenderTextureCost[],
): number | null {
  let sum: number = 0;
  for (const texture of textures) {
    if (texture.bytes === null) return null;
    sum += texture.bytes;
    if (sum > Number.MAX_SAFE_INTEGER) return null;
  }
  return sum;
}

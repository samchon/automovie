import type { IAutoMovieRenderTextureSource } from "@automovie/interface";

import { measureTextureStorage } from "./measureTextureStorage";

/*
 * R186 equirectangular conversion produces a two-dimensional half-float atlas.
 */
export function pmremBytes(
  source: IAutoMovieRenderTextureSource | undefined,
): number | null {
  if (
    source === undefined ||
    !(source.width > 0 && source.width < Infinity && source.height > 0)
  )
    return null;
  // The greatest power of two in a quarter of the width, found without a rounded logarithm.
  let cubeSize: number = 1;
  while (2 * cubeSize <= source.width / 4) cubeSize *= 2;
  return measureTextureStorage({
    width: 3 * Math.max(cubeSize, 112),
    height: 4 * cubeSize,
    bytesPerTexel: 8,
    mipmapped: false,
  });
}

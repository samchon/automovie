import type { IAutoMovieRenderTextureSource } from "@automovie/interface";

import { readTextureFormatBytes } from "../render-inventory/readTextureFormatBytes";
import { measureTextureStorage } from "./measureTextureStorage";

/**
 * Bytes of a texture source: the host's own count, or without one the count
 * from its extents and the word for its format.
 */
export function measureTextureSource(
  source: Omit<IAutoMovieRenderTextureSource, "asset">,
  mipmapped: boolean,
): number | null {
  return source.storageBytes !== undefined
    ? source.storageBytes
    : measureTextureStorage({
        width: source.width,
        height: source.height,
        bytesPerTexel: readTextureFormatBytes(source.format),
        mipmapped,
      });
}

import type { IAutoMovieRenderTextureSource } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { measureTextureStorage } from "./measureTextureStorage";

/*
 * R186 equirectangular conversion produces a two-dimensional half-float atlas.
 */
export function pmremBytes(
  source: IAutoMovieRenderTextureSource | undefined,
): number | null {
  if (source === undefined || source.width <= 0 || source.height <= 0)
    return null;
  const cubeSize: number = Math.max(
    1,
    powBinary64(2, Math.floor(Math.log2(source.width / 4))),
  );
  return measureTextureStorage({
    width: 3 * Math.max(cubeSize, 112),
    height: 4 * cubeSize,
    bytesPerTexel: 8,
    mipmapped: false,
  });
}

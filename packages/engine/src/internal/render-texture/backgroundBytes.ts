import type { IAutoMovieRenderTextureSource } from "@automovie/interface";
import { readTextureFormatBytes } from "../render-inventory/readTextureFormatBytes";
import { measureTextureStorage } from "./measureTextureStorage";

/*
 * Sharp-background conversion retains six color faces and depth attachments.
 */
export function backgroundBytes(
  source: IAutoMovieRenderTextureSource | undefined,
): number | null {
  if (source === undefined) return null;
  const color: number | null = measureTextureStorage({
    width: source.height,
    height: source.height,
    bytesPerTexel: readTextureFormatBytes(
      source.environmentBackgroundFormat,
    ),
    mipmapped: source.generateMipmaps ?? source.mipmapped,
  });
  const depth: number | null = measureTextureStorage({
    width: source.height,
    height: source.height,
    bytesPerTexel: 4,
    mipmapped: false,
  });
  const bytes: number | null =
    color === null || depth === null ? null : 6 * (color + depth);
  return bytes !== null ? bytes : null;
}

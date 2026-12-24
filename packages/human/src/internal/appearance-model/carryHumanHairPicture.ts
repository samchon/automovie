import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type { IAutoMovieImage } from "@automovie/interface";

/**
 * Carry a picture of hairs in a model.
 *
 * @param kind What it shows.
 * @param tokens Everything it was drawn from, which its id digests.
 * @param width Texels across.
 * @param height Texels down.
 * @param pixels Four bytes a texel.
 */
export function carryHumanHairPicture(
  kind: string,
  tokens: readonly string[],
  width: number,
  height: number,
  pixels: Uint8Array,
): IAutoMovieImage {
  return {
    id: `human.hair.${kind}.${AutoMovieGeometryRandom.deriveSeed(kind, String(width), String(height), ...tokens)}`,
    mimeType: "image/png",
    data: AutoMovieGeometryPicture.encodeAutoMoviePng({
      width,
      height,
      channels: 4,
      pixels,
    }),
  };
}

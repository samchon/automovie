import type { IAutoMovieTextureReference } from "@automovie/interface";

/**
 * Read a picture of hairs over a card.
 *
 * @param asset Id of the picture.
 * @param colorSpace How its bytes are read.
 */
export function bindHumanHairPicture(
  asset: string,
  colorSpace: "srgb" | "linear",
): IAutoMovieTextureReference {
  return {
    asset,
    texCoord: 0,
    colorSpace,
    sampler: {
      wrapS: "clamp",
      wrapT: "clamp",
      minFilter: "linearMipmapLinear",
      magFilter: "linear",
    },
  };
}

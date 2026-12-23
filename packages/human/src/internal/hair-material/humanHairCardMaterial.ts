import type {
  AutoMovieHumanHairColor,
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import { humanHairMaterial } from "./humanHairMaterial";

/**
 * Surface of cards of one hair colour, whose pictures hold the hairs.
 *
 * It is the surface of a head of strands. The picture darkens its colour as the
 * vertex colours of strands do, cuts it where no hair lies and turns the
 * stretched lobe across each hair.
 *
 * @param color Hair colour.
 * @param pictures Ids of the shade and of the direction, and the coverage at
 *   which the shade is cut.
 */
export function humanHairCardMaterial(
  color: AutoMovieHumanHairColor,
  pictures: { readonly shade: string; readonly flow: string; readonly cutoff: number },
): IAutoMovieMaterial {
  const strands: IAutoMovieMaterial = humanHairMaterial(color, true);
  function bind(asset: string, colorSpace: "srgb" | "linear"): IAutoMovieTextureReference {
    return {
      asset,
      texCoord: 0,
      colorSpace,
      sampler: { wrapS: "clamp", wrapT: "clamp", minFilter: "linearMipmapLinear", magFilter: "linear" },
    };
  }
  return {
    ...strands,
    id: "hair.cards",
    doubleSided: true,
    alphaMode: "mask",
    alphaCutoff: pictures.cutoff,
    baseColorTexture: bind(pictures.shade, "srgb"),
    anisotropy: { ...strands.anisotropy!, texture: bind(pictures.flow, "linear") },
    // The fourth channel dims the reflection of hair under other hair.
    specularIntensityTexture: bind(pictures.flow, "linear"),
  };
}

import type {
  AutoMovieHumanHairColor,
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import { bindHumanHairPicture } from "./bindHumanHairPicture";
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
  const surface: IAutoMovieMaterial = humanHairMaterial(color, true);
  const flow: IAutoMovieTextureReference = bindHumanHairPicture(pictures.flow, "linear");
  return {
    ...surface,
    id: "hair.cards",
    doubleSided: true,
    alphaMode: "mask",
    alphaCutoff: pictures.cutoff,
    baseColorTexture: bindHumanHairPicture(pictures.shade, "srgb"),
    anisotropy: { ...surface.anisotropy!, texture: flow },
    // The fourth channel dims the reflection of hair under other hair.
    specularIntensityTexture: flow,
  };
}

import type {
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { HumanHairColor } from "./HumanHairColor";
import { bindHumanHairPicture } from "./bindHumanHairPicture";
import { humanHairMaterial } from "./humanHairMaterial";

/**
 * Surface of the core, the strips or the strokes of one hair colour, whose pictures hold the hairs.
 *
 * It is the surface of a head of strands. The picture darkens its colour as the
 * vertex colours of strands do, fades it where little hair lies, turns the highlight
 * across each hair and dims the light on hair under other hair.
 *
 * Strips and strokes are blended, so they have to be drawn from the inside out, after
 * everything opaque. The core under them is masked and hides what lies behind it. Its
 * pictures go around the head and repeat across.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the blended cards of its
 *   portrait, which write no depth, and the threshold of the volume of its game mesh
 *
 * @param id Id of the material.
 * @param color Hair colour.
 * @param pictures Ids of the shade and of the direction.
 */
export function humanHairCardMaterial(
  id: "hair.cards" | "hair.core" | "hair.strokes",
  color: HumanHairColor,
  pictures: { readonly shade: string; readonly flow: string },
): IAutoMovieMaterial {
  const surface: IAutoMovieMaterial = humanHairMaterial(color, true);
  const core: boolean = id === "hair.core";
  const bind = (
    asset: string,
    colorSpace: "srgb" | "linear",
  ): IAutoMovieTextureReference => {
    const picture: IAutoMovieTextureReference = bindHumanHairPicture(
      asset,
      colorSpace,
    );
    return core
      ? { ...picture, sampler: { ...picture.sampler!, wrapS: "repeat" } }
      : picture;
  };
  const flow: IAutoMovieTextureReference = bind(pictures.flow, "linear");
  return {
    ...surface,
    id,
    ...(core ? { alphaMode: "mask", alphaCutoff: 0.47 } : { alphaMode: "blend" }),
    baseColorTexture: bind(pictures.shade, "srgb"),
    anisotropy: { ...surface.anisotropy!, texture: flow },
    // The fourth channel is the light that other hair leaves.
    specularIntensityTexture: flow,
  };
}
